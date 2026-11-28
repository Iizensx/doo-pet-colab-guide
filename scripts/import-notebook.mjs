// นำเข้ากราฟ ตาราง ข้อความผลลัพธ์ และโค้ดจาก Notebook ที่บันทึกไว้ โดยไม่รัน Notebook
// ใช้: node scripts/import-notebook.mjs "<พาธ .ipynb>"            → Part 1 (หรือกำหนด DOOPET_NOTEBOOK / วางไฟล์ไว้ที่ .source/)
//     node scripts/import-notebook.mjs --part 2 "<พาธ .ipynb>"   → Part 2 (Notebook รอบเพิ่ม Dataset) แยกไฟล์ข้อมูลและ Asset จาก Part 1
// รันซ้ำได้: ภาพที่มี Hash เดิมจะไม่ถูกเขียนซ้ำ และใช้ไฟล์เดิมใน assets/ ถ้าเนื้อหาไฟล์ตรงกัน
import { readFile, writeFile, mkdir, readdir, rm, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const args = process.argv.slice(2);
const partFlag = args.indexOf('--part');
const PART = partFlag >= 0 ? String(args.splice(partFlag, 2)[1]) : '1';
if (!['1', '2'].includes(PART)) { console.error('--part ต้องเป็น 1 หรือ 2'); process.exit(1); }
const P = PART === '1'
  ? { map: '../content/notebook-map.mjs', json: 'content/notebook-import.json', assets: 'assets/colab', doc: 'docs/notebook-mapping.md', cmd: 'npm run import -- "<notebook>"' }
  : { map: '../content/part2/notebook-map.mjs', json: 'content/part2/notebook-import.json', assets: 'assets/colab-part2', doc: 'docs/notebook-mapping-part2.md', cmd: 'npm run import -- --part 2 "<notebook>"' };
const { topicCells, notebookFile } = await import(P.map);

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const nbPath = args[0] || (PART === '1' ? process.env.DOOPET_NOTEBOOK : process.env.DOOPET_NOTEBOOK_PART2) || path.join(root, '.source', notebookFile);
const sha = (b) => createHash('sha256').update(b).digest('hex');
const LONG_LOG = 2000;

let raw;
try { raw = await readFile(nbPath); }
catch { console.error(`ไม่พบ Notebook: ${nbPath}\nต้องการไฟล์ ${notebookFile} — ส่งพาธเป็นอาร์กิวเมนต์ หรือวางไว้ที่ .source/`); process.exit(1); }
const nb = JSON.parse(raw.toString('utf8'));
const join = (x) => Array.isArray(x) ? x.join('') : (x ?? '');
const cellId = (c) => c.metadata?.id || c.id;

// ---------- ปิดบังข้อมูลลับ (บันทึกเฉพาะชนิดและตำแหน่ง ไม่เก็บค่า) ----------
const PLACEHOLDER = /^(your_|<|x{4,}|\*+|\.\.\.|changeme|todo)/i;
const RULES = [
  { kind: 'ค่าใน Environment ที่เป็น Key/Token/Secret/Password', re: /(os\.environ\[\s*['"][A-Z0-9_]*(?:KEY|TOKEN|SECRET|PASS(?:WORD)?)[A-Z0-9_]*['"]\s*\]\s*=\s*)(['"])([^'"\n]+)\2/g, group: 3 },
  { kind: 'ตัวแปร api_key/token/secret/password', re: /(\b[\w]*(?:api_?key|token|secret|password)\w*\s*=\s*)(['"])([^'"\n]{8,})\2/gi, group: 3 },
  { kind: 'Token รูปแบบผู้ให้บริการ (ghp_/hf_/sk-/AIza)', re: /()()\b((?:ghp|gho|github_pat|hf)_[A-Za-z0-9_]{16,}|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,})/g, group: 3 },
  { kind: 'รหัสโฟลเดอร์ Google Drive (shortcut-targets-by-id)', re: /(\.shortcut-targets-by-id\/)()([A-Za-z0-9_-]{15,})/g, group: 3 },
];
function mask(text, where, cell, masked) {
  let out = text;
  for (const r of RULES) {
    out = out.replace(r.re, (m, pre = '', q = '', val = '') => {
      if (PLACEHOLDER.test(val)) return m;
      masked.push({ cell, where, kind: r.kind });
      return `${pre}${q}***ปิดบัง***${q}`;
    });
  }
  return out;
}

// ---------- แปลงตาราง HTML ของ Pandas เป็นข้อมูล (ไม่เก็บ/ไม่รัน HTML หรือ Script) ----------
const ENT = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
const text = (s) => s.replace(/<[^>]*>/g, '').replace(/&(lt|gt|amp|quot|#39|nbsp);/g, (m) => ENT[m]).replace(/\s+/g, ' ').trim();
function parseTable(html) {
  const t = html.match(/<table[\s\S]*?<\/table>/i);
  if (!t) return null;
  const sect = (tag) => (t[0].match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i')) || [, ''])[1];
  // รองรับ rowspan/colspan ของ MultiIndex: กระจายค่าไปทุกช่องที่เซลล์นั้นครอบคลุม ตัวเลขจึงไม่เลื่อนคอลัมน์
  const span = (attrs, name) => Math.max(1, Number((attrs.match(new RegExp(`${name}\\s*=\\s*["']?(\\d+)`, 'i')) || [, 1])[1]));
  const rows = (s) => {
    const grid = [];
    [...s.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].forEach((r, ri) => {
      grid[ri] = grid[ri] || [];
      let col = 0;
      for (const c of r[1].matchAll(/<(th|td)([^>]*)>([\s\S]*?)<\/\1>/gi)) {
        while (grid[ri][col] !== undefined) col++;
        const rs = span(c[2], 'rowspan'), cs = span(c[2], 'colspan'), v = text(c[3]);
        for (let y = 0; y < rs; y++) for (let x = 0; x < cs; x++) { grid[ri + y] = grid[ri + y] || []; grid[ri + y][col + x] = v; }
        col += cs;
      }
    });
    return grid.map((r) => Array.from(r, (v) => v ?? ''));
  };
  const head = rows(sect('thead')), body = rows(sect('tbody'));
  if (!body.length) return null;
  return { head, rows: body };
}

// ---------- ภาพ: ใช้ไฟล์เดิมถ้าเนื้อหาตรงกัน ----------
async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p)); else if (/\.(png|jpe?g|svg)$/i.test(e.name)) out.push(p);
  }
  return out;
}
// Part 1 ใช้ไฟล์เดิมใน assets/ ได้ (ยกเว้นของ Part 2) ส่วน Part 2 ใช้ซ้ำเฉพาะใน assets/colab-part2 เพื่อแยกกราฟของแต่ละ Part
const known = new Map();
const knownFiles = PART === '1' ? (await walk(path.join(root, 'assets'))).filter((p) => !p.split(path.sep).includes('colab-part2')) : await walk(path.join(root, P.assets));
for (const p of knownFiles) known.set(sha(await readFile(p)), path.relative(root, p).split(path.sep).join('/'));
const groupDir = (id) => PART === '2' ? ({ a: 'a-round-a', b: 'b-round-b', c: 'c-round-c', d: 'd-final' }[id[0]] || 'other') : id.startsWith('s0') ? '00-prep' : (id.startsWith('1.') || id.startsWith('s1')) ? '01-eda' : id.startsWith('2.') ? '02-clean' : id.startsWith('3.') ? '03-eda-after' : '04-export';
const pngSize = (b) => ({ width: b.readUInt32BE(16), height: b.readUInt32BE(20) });
const used = new Set(); let written = 0, reused = 0;

async function saveImage(topic, cid, k, mime, b64) {
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg' }[mime];
  const buf = mime === 'image/svg+xml' ? Buffer.from(join(b64), 'utf8') : Buffer.from(join(b64), 'base64');
  const h = sha(buf);
  const size = ext === 'png' ? pngSize(buf) : {};
  if (known.has(h)) { reused++; used.add(known.get(h)); return { src: known.get(h), sha256: h, ...size }; }
  const rel = `${P.assets}/${groupDir(topic)}/${topic.replace(/\./g, '_')}__${cid.replace(/[^\w-]/g, '_')}__o${k}.${ext}`;
  await mkdir(path.dirname(path.join(root, rel)), { recursive: true });
  await writeFile(path.join(root, rel), buf); written++;
  known.set(h, rel); used.add(rel);
  return { src: rel, sha256: h, ...size };
}

// ---------- จับคู่หัวข้อ ----------
const byId = new Map();
nb.cells.forEach((c, i) => { if (cellId(c)) byId.set(cellId(c), { c, i }); });
const codeOrder = nb.cells.map((c, i) => [c, i]).filter(([c]) => c.cell_type === 'code').map(([, i]) => i);
const masked = [];
const out = { source: { file: path.basename(nbPath), expected: notebookFile, sha256: sha(raw), cells: nb.cells.length, codeCells: codeOrder.length }, topics: {}, masked };

for (const [topic, cfg] of Object.entries(topicCells)) {
  const t = { heading: cfg.heading, deps: cfg.deps || [], notes: cfg.notes || [], cells: [], outputs: [], skipped: [], withheld: [] };
  for (const cid of cfg.cells) {
    const hit = byId.get(cid);
    if (!hit || hit.c.cell_type !== 'code') throw new Error(`หัวข้อ ${topic}: ไม่พบ code cell ${cid}`);
    const { c, i } = hit;
    const original = join(c.source);
    const code = mask(original, 'code', cid, masked);
    const parts = code.split(/(?=^# \d+\))/m).filter((s) => s.length);
    if (parts.join('') !== code) throw new Error('แยกช่วงโค้ดแล้วต่อกลับไม่ตรง ' + cid);
    t.cells.push({ id: cid, position: i + 1, codeIndex: codeOrder.indexOf(i) + 1, execution: c.execution_count ?? null, code, sourceSha: sha(original), masked: code !== original, parts, lines: code.split('\n').length });
    const pick = cfg.outputs?.[cid];
    const outs = c.outputs || [];
    if (!outs.length) t.outputs.push({ cell: cid, index: null, kind: 'none', text: 'ยังไม่มีผลลัพธ์ที่บันทึกไว้' });
    for (const [k, o] of outs.entries()) {
      if (pick && !pick.includes(k)) continue;
      const base = { cell: cid, index: k };
      if (o.output_type === 'stream') {
        const s = join(o.text);
        if (o.name === 'stderr') { t.skipped.push({ ...base, why: 'คำเตือน stderr (เช่น ฟอนต์ไม่มีอักขระ)' }); continue; }
        if (s.length > LONG_LOG) { t.skipped.push({ ...base, why: `Log ยาว ${s.length.toLocaleString('en-US')} ตัวอักษร` }); continue; }
        t.outputs.push({ ...base, kind: 'text', text: mask(s.replace(/\s+$/, ''), 'output', cid, masked) });
        continue;
      }
      if (o.output_type === 'error') { t.outputs.push({ ...base, kind: 'error', text: `${o.ename}: ${o.evalue}` }); continue; }
      const d = o.data || {};
      const img = ['image/png', 'image/jpeg', 'image/svg+xml'].find((m) => d[m]);
      if (img) {
        const why = cfg.withhold?.[cid]?.[k];
        const plain = join(d['text/plain']);
        if (why) { const buf = Buffer.from(join(d[img]), 'base64'); t.withheld.push({ ...base, why, figure: plain, ...pngSize(buf) }); continue; }
        t.outputs.push({ ...base, kind: 'figure', figure: plain, ...(await saveImage(topic, cid, k, img, d[img])) });
        continue;
      }
      if (d['application/vnd.jupyter.widget-view+json']) { t.skipped.push({ ...base, why: 'Progress bar / Widget' }); continue; }
      if (d['text/html'] && /<table/i.test(join(d['text/html']))) {
        const tbl = parseTable(join(d['text/html']));
        if (tbl) { t.outputs.push({ ...base, kind: 'table', ...tbl, plain: join(d['text/plain']) }); continue; }
      }
      if (d['text/plain']) { t.outputs.push({ ...base, kind: 'text', text: mask(join(d['text/plain']), 'output', cid, masked) }); continue; }
      t.skipped.push({ ...base, why: 'ชนิด Output ที่ไม่แสดง: ' + Object.keys(d).join(', ') });
    }
  }
  out.topics[topic] = t;
}

// ลบไฟล์ใน assets/colab ที่ไม่ได้ถูกอ้างถึงแล้ว (เฉพาะโฟลเดอร์ที่สคริปต์นี้สร้าง)
let removed = 0;
for (const p of await walk(path.join(root, P.assets))) {
  const rel = path.relative(root, p).split(path.sep).join('/');
  if (!used.has(rel)) { await rm(p); removed++; }
}

const json = JSON.stringify(out, null, 1) + '\n';
const target = path.join(root, P.json);
await mkdir(path.dirname(target), { recursive: true });
const prev = await readFile(target, 'utf8').catch(() => '');
if (prev !== json) await writeFile(target, json);

// เอกสารรายการจับคู่ อ่านได้บน GitHub
const md = [`# รายการจับคู่หัวข้อเว็บ → Notebook (Part ${PART})`, '', `สร้างอัตโนมัติด้วย \`${P.cmd}\` จาก \`${notebookFile}\` (SHA-256 ${out.source.sha256.slice(0, 16)}…) ห้ามแก้มือ`, '',
  '| หัวข้อเว็บ | หัวข้อใน Notebook | Cell (ลำดับในไฟล์ · Cell ID · execution) | กราฟ | ตาราง | ข้อความ | ยังไม่นำขึ้น |', '|---|---|---|---|---|---|---|'];
for (const [id, t] of Object.entries(out.topics)) {
  const n = (k) => t.outputs.filter((o) => o.kind === k).length;
  md.push(`| ${id} | ${t.heading} | ${t.cells.map((c) => `#${c.position} · \`${c.id}\` · ${c.execution ?? 'ไม่มี'}`).join('<br>')} | ${n('figure')} | ${n('table')} | ${n('text')} | ${t.withheld.length} |`);
}
md.push('', '## ข้อมูลที่ปิดบัง', '', masked.length ? masked.map((m) => `- Cell \`${m.cell}\` (${m.where}): ${m.kind}`).join('\n') : '- ไม่มี', '');
await writeFile(path.join(root, P.doc), md.join('\n'));

const figs = Object.values(out.topics).flatMap((t) => t.outputs.filter((o) => o.kind === 'figure'));
console.log(`Part ${PART}: นำเข้า ${Object.keys(out.topics).length} หัวข้อ · กราฟ ${figs.length} (เขียนใหม่ ${written}, ใช้ไฟล์เดิม ${reused}) · ลบไฟล์ค้าง ${removed} · ปิดบัง ${masked.length} จุด · ${prev === json ? 'ข้อมูลไม่เปลี่ยน' : 'อัปเดต content/notebook-import.json'}`);
