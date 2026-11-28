import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chapters } from '../content/chapters.mjs';
import { topics as topicContent } from '../content/topics.mjs';
import { combinedCode } from '../section-view.js';
import { groups as part2Groups, topics as part2Content } from '../content/part2/topics.mjs';
const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const notebook = JSON.parse(await readFile(path.join(root, 'content/notebook-import.json'), 'utf8'));
const outline = await readFile(path.join(root, 'docs/content-outline.md'), 'utf8');
const segment = outline.split('## 5. สารบัญหน้าคู่มือ')[1].split('## 6.')[0];
const groups = [];
for (const block of segment.split('### ').slice(1)) {
  const [title] = block.split('\n');
  const topics = block.split('\n').filter(l => l.startsWith('| ') && !/^\| (หน้า|---)/.test(l)).map((l, i) => {
    const [label, method, output] = l.split('|').slice(1, -1).map(s => s.trim());
    const [name, level = 'ปานกลาง'] = label.split(' — ');
    const prefix = name.match(/^(\d+\.\d+)(?: ([A-D]))?/);
    const id = prefix ? prefix[1] + (prefix[2] ? '-' + prefix[2].toLowerCase() : '') : `s${groups.length}-${i}`;
    return { id, title: name, level, method, output, group: groups.length, full: (id === '2.3' || Boolean(chapters[id]) || Boolean(topicContent[id])) && Boolean(notebook.topics[id]) };
  });
  groups.push({ title, topics });
}
const code = await readFile(path.join(root, 'assets/mapping-code.py'), 'utf8');
const codeParts = code.split(/(?=^# [1-7]\))/m).filter(s => s.trim());
for (const chapter of Object.values(chapters)) {
  const source = await readFile(path.join(root, 'assets', chapter.codeFile), 'utf8');
  chapter.codeParts = source.split(/(?=^# \d+\))/m).filter(s => s.trim());
  if (chapter.partIndices?.some(i => !chapter.codeParts[i])) throw new Error('Missing code section: '+chapter.codeFile);
}
const rows = [
  ['healthy','healthy','keep',3369,'คงคลาสปกติ'],
  ['bacterial dermatosis','bacterial_dermatosis','keep',2190,'คงกลุ่มเดิมและปรับรูปแบบชื่อ'],
  ['fungal infection','fungal_infection','keep',2968,'คงกลุ่มเดิมและปรับรูปแบบชื่อ'],
  ['ringworm','fungal_infection','merge',2362,'ใน Mapping โครงการจัดเป็นกลุ่มย่อยของ fungal infection'],
  ['hypersensitivity','hypersensitivity','keep',601,'คงกลุ่มเป้าหมาย'],
  ['hypersensitivity dermatitis','hypersensitivity','merge',1308,'Mapping โครงการจัดเข้ากลุ่ม hypersensitivity'],
  ['hypersensitivity allergic dermatosis','hypersensitivity','merge',89,'Mapping โครงการจัดเข้ากลุ่ม hypersensitivity'],
  ['demodicosis','demodicosis','keep',1724,'คงเป็นคลาสแยก'],
  ['dermatitis','dermatitis','keep',1571,'คงคำกว้างเป็นคลาสแยก จัดการภาพข้ามคลาสในขั้นถัดไป'],
  ['hotspot',null,'drop',96,'ข้อมูลน้อยตามเกณฑ์และขอบเขตที่โครงการเลือก'],
  ['flea allergy',null,'drop',76,'ข้อมูลน้อยตามเกณฑ์และขอบเขตที่โครงการเลือก'],
  ['mange',null,'drop',63,'ข้อมูลน้อยตามเกณฑ์และขอบเขตที่โครงการเลือก']
];
// ---------- Part 2: Notebook รอบเพิ่ม Dataset (แยกข้อมูล กราฟ และโค้ดจาก Part 1) ----------
const notebook2 = JSON.parse(await readFile(path.join(root, 'content/part2/notebook-import.json'), 'utf8'));
const groups2 = part2Groups.map((g, gi) => ({ title: g.title, cat: g.cat, topics: g.topics.map((t) => ({ ...t, group: gi, full: Boolean(part2Content[t.id]) && Boolean(notebook2.topics[t.id]) })) }));
for (const t of groups2.flatMap(g => g.topics)) {
  if (!notebook2.topics[t.id]) throw new Error('Part 2 หัวข้อไม่มีข้อมูลจาก Notebook: ' + t.id);
  if (!part2Content[t.id]) throw new Error('Part 2 หัวข้อไม่มีคำอธิบาย: ' + t.id);
}
for (const [id, t] of Object.entries(notebook2.topics)) for (const o of t.outputs) if (o.kind === 'figure') {
  if (!o.src.startsWith('assets/colab-part2/')) throw new Error(`Part 2 ใช้กราฟนอกโฟลเดอร์ของตัวเอง: ${o.src} (${id})`);
  await readFile(path.join(root, o.src)).catch(() => { throw new Error(`ไม่พบไฟล์กราฟ ${o.src} (${id})`); });
}
const part2 = { groups: groups2, topicContent: part2Content, notebook: notebook2, source: notebook2.source.file, updated: '27 พฤศจิกายน 2026' };
await mkdir(path.join(root, 'dist'), { recursive: true });
for (const t of groups.flatMap(g => g.topics)) if (!notebook.topics[t.id]) throw new Error('หัวข้อไม่มีข้อมูลจาก Notebook: ' + t.id);
for (const [id, t] of Object.entries(notebook.topics)) for (const o of t.outputs) if (o.kind === 'figure') await readFile(path.join(root, o.src)).catch(() => { throw new Error(`ไม่พบไฟล์กราฟ ${o.src} (${id})`); });
for (const file of ['index.html', 'styles.css', 'app.js', 'chapter-view.js', 'section-view.js']) await cp(path.join(root,file), path.join(root,'dist',file));
await cp(path.join(root,'assets'),path.join(root,'dist/assets'),{recursive:true});
await cp(path.join(root,'docs'),path.join(root,'dist/docs'),{recursive:true});
await mkdir(path.join(root,'dist/code'),{recursive:true});
for (const [id,t] of Object.entries(notebook.topics)) await writeFile(path.join(root,'dist/code',id+'.py'),combinedCode(id,t,notebook.source.file));
await mkdir(path.join(root,'dist/code/part-2'),{recursive:true});
for (const [id,t] of Object.entries(notebook2.topics)) await writeFile(path.join(root,'dist/code/part-2',id+'.py'),combinedCode(id,t,notebook2.source.file));
await writeFile(path.join(root,'dist/data.json'),JSON.stringify({groups,codeParts,rows,chapters,topicContent,notebook,part2,source:'อันจรืง_อ่านใช้_Dataset_DOG_image_2.ipynb',updated:'27 พฤศจิกายน 2026'}));
await writeFile(path.join(root,'dist/.nojekyll'),'');
const all = groups.flatMap(g=>g.topics);
console.log(`Built ${groups.length} groups / ${all.length} topic pages; ${all.filter(t=>t.full).length} detailed pages; ${Object.values(notebook.topics).flatMap(t=>t.outputs).filter(o=>o.kind==='figure').length} figures; code files ${Object.keys(notebook.topics).length}. Part 2: ${groups2.length} groups / ${groups2.flatMap(g=>g.topics).length} topics; withheld images ${Object.values(notebook2.topics).flatMap(t=>t.withheld).length}.`);
