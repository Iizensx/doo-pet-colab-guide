// แสดงหลักฐานจาก Notebook (กราฟ/ตาราง/ข้อความ) และโค้ดต้นฉบับ — แสดงเป็นข้อความเท่านั้น ไม่รัน Python
// ทุกข้อความผ่าน escape ก่อนลง HTML; ตารางสร้างจากข้อมูลที่แปลงแล้ว ไม่ใช้ HTML จาก Output

export function combinedCode(id, t, source = '') {
  const n = t.cells.length;
  const head = `# ===== โค้ดทั้งหมดของหัวข้อ ${id} · ${t.heading}\n# ที่มา: ${source} · คัดลอกจาก Notebook โดยไม่ได้แก้ไข (ยกเว้นค่าที่ปิดบังถ้ามี)\n# ต้องรันต่อจาก Cell ก่อนหน้าใน Notebook: ${t.deps.map(([d]) => d).join(', ') || 'ไม่มี'}\n`;
  return head + t.cells.map((c, i) => `\n# ----- Cell ${i + 1}/${n} · ลำดับที่ ${c.position} ใน Notebook · Cell ID ${c.id} · execution ${c.execution ?? 'ไม่มี'}\n${c.code}${c.code.endsWith('\n') ? '' : '\n'}`).join('');
}

export function renderEvidence(id, t, e, opts = {}) {
  if (!t) return '';
  const ann = opts.figures || {};
  const where = (o) => {
    const c = t.cells.find((x) => x.id === o.cell);
    return `Cell #${c?.position ?? '?'} · <code>${e(o.cell)}</code> · Output ${o.index === null ? '—' : o.index + 1}`;
  };
  const items = t.outputs.filter((o) => !(opts.skipFigures && o.kind === 'figure')).map((o) => {
    if (o.kind === 'figure') {
      const a = ann[`${o.cell}#${o.index}`] || {};
      const title = a.title || o.figure || 'กราฟจาก Output';
      return `<figure class="evidence-figure"><button class="graph-frame" data-zoom-src="${e(o.src)}" data-zoom-title="${e(title)}" aria-label="ขยายกราฟ: ${e(title)}"><img src="${e(o.src)}" alt="${e(title)}" width="${o.width || ''}" height="${o.height || ''}" loading="lazy"><span>กดเพื่อขยายกราฟต้นฉบับ</span></button><figcaption><strong>${e(title)}</strong><small>${where(o)} · ภาพ PNG จาก Output (${o.width}×${o.height} px) ไม่ได้วาดใหม่</small></figcaption>${a.how ? `<p class="mini-heading">วิธีอ่าน</p><ul class="read-graph">${a.how.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : ''}${a.insight ? `<p class="mini-heading">ข้อสังเกตสำคัญ</p><ul class="read-graph">${a.insight.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : ''}</figure>`;
    }
    if (o.kind === 'table') {
      const head = o.head.length ? `<thead>${o.head.map((r) => `<tr>${r.map((c) => `<th scope="col">${e(c)}</th>`).join('')}</tr>`).join('')}</thead>` : '';
      return `<div class="evidence-table"><p class="caption">ตารางจาก Output · ${where(o)} · ${o.rows.length} แถว</p><div class="table-scroll" tabindex="0" role="region" aria-label="ตารางผลลัพธ์ เลื่อนแนวนอนได้"><table class="output-table">${head}<tbody>${o.rows.map((r) => `<tr>${r.map((c, i) => i === 0 ? `<th scope="row">${e(c)}</th>` : `<td${/^-?[\d.,]+%?$/.test(c) ? ' class="num"' : ''}>${e(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    }
    if (o.kind === 'text' || o.kind === 'error') return `<div class="evidence-text"><p class="caption">${o.kind === 'error' ? 'ข้อผิดพลาดที่บันทึก' : 'ข้อความผลลัพธ์'} · ${where(o)}</p><pre class="output-text">${e(o.text)}</pre></div>`;
    return `<p class="note">${e(o.text || 'ยังไม่มีผลลัพธ์ที่บันทึกไว้')} · ${where(o)}</p>`;
  });
  const withheld = t.withheld.length ? `<div class="note warning"><strong>ภาพที่ยังไม่นำขึ้นเว็บ ${t.withheld.length} ภาพ</strong><ul class="read-graph">${t.withheld.map((w) => `<li>${where(w)} · ${w.width}×${w.height} px — ${e(w.why)}</li>`).join('')}</ul></div>` : '';
  const counts = t.skipped.reduce((m, s) => (m[s.why] = (m[s.why] || 0) + 1, m), {});
  const skipped = t.skipped.length ? `<p class="caption">ไม่แสดง: ${Object.entries(counts).map(([w, n]) => `${e(w)} (${n})`).join(' · ')}</p>` : '';
  const none = !items.length && !t.withheld.length ? `<p class="note">ยังไม่มีผลลัพธ์ที่บันทึกไว้ที่แสดงได้ในส่วนนี้</p>` : '';
  if (!items.length && !withheld && !skipped && opts.skipFigures) return '';
  return `<section class="panel evidence"><p class="mini-heading">${e(opts.kicker || 'ผลลัพธ์จริงจาก Colab')}</p><h2>${e(opts.heading || 'กราฟ / ตาราง / ข้อความที่บันทึกใน Notebook')}</h2><p class="caption">ผลที่บันทึกไว้ใน Notebook (Saved Output) ไม่ใช่ผลรันใหม่ เรียงตามลำดับใน Colab</p>${items.join('')}${none}${withheld}${skipped}</section>`;
}

export function renderNotes(t, e) {
  if (!t?.notes?.length) return '';
  return `<div class="note warning"><strong>หมายเหตุความสอดคล้องระหว่างโค้ดกับ Output</strong><ul class="read-graph">${t.notes.map((n) => `<li>${e(n)}</li>`).join('')}</ul></div>`;
}

// ctx: codeBase = โฟลเดอร์ไฟล์ .py ของ Part นั้น, stepHref = ลิงก์หัวข้อของ Part นั้น (ค่าเริ่มต้นคือ Part 1)
const CTX = { codeBase: 'code/', stepHref: (id) => `#/step/${encodeURIComponent(id)}` };
export function renderFullCode(id, t, e, titleOf = (x) => x, ctx = CTX) {
  if (!t) return '';
  ctx = { ...CTX, ...ctx };
  const lines = t.cells.reduce((s, c) => s + c.lines, 0);
  const deps = t.deps.length ? `<ul class="deps">${t.deps.map(([d, why]) => `<li><a href="${e(ctx.stepHref(d))}">${e(titleOf(d))}</a> — ${e(why)}</li>`).join('')}</ul>` : '<p>ไม่มี Cell ที่ต้องรันก่อน</p>';
  const masked = t.cells.some((c) => c.masked) ? '<p class="note warning">มีค่าที่ปิดบังในโค้ดของหัวข้อนี้ (แสดงเป็น ***ปิดบัง***)</p>' : '';
  return `<section class="panel full-code"><p class="mini-heading">โค้ดต้นฉบับ</p><h2>โค้ดทั้งหมดของส่วนนี้</h2><div class="dep-box"><strong>ต้องรันก่อน (Dependency)</strong>${deps}<p class="caption">โค้ดแต่ละหัวข้อใช้ตัวแปรจาก Cell ก่อนหน้า ไม่จำเป็นต้องรันแยกได้ · เว็บแสดงเป็นข้อความ ไม่รันโค้ด</p></div>${masked}
  <details class="code-all"><summary>ดูโค้ดทั้งหมดของส่วนนี้ <small>${t.cells.length} Cell · ${lines} บรรทัด</small></summary><div class="code-toolbar"><span>Python / Colab · เรียงตาม Notebook</span><span class="code-actions"><button class="copy" data-copy-all="${e(id)}">คัดลอกโค้ดทั้งหมด</button><a class="copy" href="${e(ctx.codeBase)}${e(id)}.py" download="doo-pet-${e(ctx.codeBase.includes('part-2') ? 'part2-' : '')}${e(id)}.py">ดาวน์โหลด .py</a></span></div>
  ${t.cells.map((c, i) => `<div class="code-cell"><div class="code-cell-head"><strong>Cell ${i + 1}/${t.cells.length}</strong><span>ลำดับที่ ${c.position} ใน Notebook · Cell ID <code>${e(c.id)}</code> · execution ${c.execution ?? 'ไม่มี'} · ${c.lines} บรรทัด</span><button class="copy" data-copy-cell="${e(id)}|${i}">คัดลอก Cell นี้</button></div><pre><code>${e(c.code)}</code></pre></div>`).join('')}</details></section>`;
}

export function renderSegments(id, t, e) {
  if (!t) return '';
  return `<section class="panel"><p class="mini-heading">เข้าใจวิธีทำ</p><h2>ดูโค้ดแยกช่วงพร้อมคำอธิบาย</h2><p>แบ่งตามหมายเลขคอมเมนต์ <code># 1)</code> <code># 2)</code> ในต้นฉบับ หัวข้อของแต่ละช่วงคือคำอธิบายที่เขียนไว้ใน Notebook</p>${t.cells.map((c, ci) => `${t.cells.length > 1 ? `<p class="mini-heading">Cell ${ci + 1}/${t.cells.length} · <code>${e(c.id)}</code></p>` : ''}${c.parts.map((p, pi) => {
    const label = p.split('\n').find((l) => /^# \d+\)/.test(l))?.replace(/^#\s*/, '') || p.split('\n').find((l) => /^\s*#/.test(l))?.replace(/^\s*#+\s*/, '') || 'ส่วนเตรียมและ Import';
    return `<details><summary>${e(label)}</summary><div class="code-toolbar"><span>ช่วง ${pi + 1}/${c.parts.length}</span><button class="copy" data-copy-part="${e(id)}|${ci}|${pi}">คัดลอกช่วงนี้</button></div><pre><code>${e(p)}</code></pre></details>`;
  }).join('')}`).join('')}</section>`;
}

export function renderTopicPage(id, c, t, e, titleOf, ctx = CTX) {
  const list = (xs) => `<ul class="read-graph">${xs.map((x) => `<li>${e(x)}</li>`).join('')}</ul>`;
  return `<p class="lead">${e(c.lead)}</p>
  ${c.facts?.length ? `<div class="facts">${c.facts.map(([n, l]) => `<div class="fact"><strong>${e(n)}</strong><span>${e(l)}</span></div>`).join('')}</div>` : ''}
  <div class="note">ตัวเลข กราฟ และตารางเป็นผลที่บันทึกใน Notebook (Saved Output) ไม่ได้รัน Dataset ใหม่ · ที่มา: หัวข้อ “${e(t.heading)}”</div>
  <section class="panel"><p class="mini-heading">ทำอะไร และทำไม</p><h2>เหตุผลของขั้นนี้</h2><p>${e(c.why)}</p><div class="flow"><div><strong>รับเข้า</strong>${e(c.io[0])}</div><div><strong>ส่งต่อ</strong>${e(c.io[1])}</div></div></section>
  ${renderEvidence(id, t, e, { figures: c.figures })}
  <section class="panel"><p class="mini-heading">พบอะไร และตัดสินใจอย่างไร</p><h2>สิ่งที่ได้จากผลลัพธ์</h2>${list(c.findings)}${c.decision ? `<div class="note"><strong>การตัดสินใจ:</strong> ${e(c.decision)}</div>` : ''}</section>
  ${renderNotes(t, e)}
  ${renderFullCode(id, t, e, titleOf, ctx)}
  ${renderSegments(id, t, e)}
  <details><summary>Library และคำสั่งที่ใช้</summary><div class="detail-body"><div class="table-scroll"><table><thead><tr><th scope="col">เครื่องมือ</th><th scope="col">หน้าที่</th></tr></thead><tbody>${c.libs.map(([a, b]) => `<tr><td><code>${e(a)}</code></td><td>${e(b)}</td></tr>`).join('')}</tbody></table></div></div></details>
  <details><summary>Input / Output ของขั้นนี้</summary><div class="detail-body"><p><strong>รับเข้า:</strong> ${e(c.io[0])}</p><p><strong>ส่งออก:</strong> ${e(c.io[1])}</p></div></details>
  <details class="quiz"><summary>คำถามซ้อมตอบ (${c.quiz.length + 1})</summary><div class="detail-body">${c.quiz.map(([q, a]) => `<details><summary>${e(q)}</summary><div class="detail-body">${e(a)}</div></details>`).join('')}<details><summary>เล่าขั้นนี้ใน 30 วินาที</summary><div class="detail-body">${e(c.recap)}</div></details></div></details>`;
}
