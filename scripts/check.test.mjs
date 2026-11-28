import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderChapter} from '../chapter-view.js';
import {renderTopicPage,renderFullCode,renderEvidence,combinedCode} from '../section-view.js';
import {createHash} from 'node:crypto';
import {readdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const data=JSON.parse(await readFile(new URL('dist/data.json',root),'utf8'));
test('สารบัญทุกหน้ามี ID ไม่ซ้ำและมีหน้าหลักครบ',()=>{
 const ts=data.groups.flatMap(g=>g.topics);
 assert.equal(data.groups.length,7);
 assert.equal(new Set(ts.map(t=>t.id)).size,ts.length);
 for(const id of ['1.1','2.3','2.5','2.6','2.7','2.9-a','2.9-b','2.9-c','2.9-d','2.10','3.5','4.2'])assert.ok(ts.some(t=>t.id===id),id);
 assert.ok(ts.every(t=>t.method&&t.output&&t.title));
 assert.equal(ts.filter(t=>t.full).length,ts.length);
});
test('ตาราง Mapping กับยอดในกราฟ Saved Output ตรงกัน',()=>{
 assert.equal(data.rows.reduce((s,r)=>s+r[3],0),16417);
 assert.equal(data.rows.filter(r=>r[2]==='drop').reduce((s,r)=>s+r[3],0),235);
 assert.equal(new Set(data.rows.filter(r=>r[1]).map(r=>r[1])).size,6);
 assert.equal(data.rows.filter(r=>r[1]==='fungal_infection').reduce((s,r)=>s+r[3],0),5330);
 assert.equal(data.rows.filter(r=>r[1]==='hypersensitivity').reduce((s,r)=>s+r[3],0),1998);
});
test('โค้ด 7 ช่วงต่อกลับเป็น Cell ต้นฉบับ และไม่รั่ว Output Metadata',async()=>{
 assert.equal(data.codeParts.length,7);
 const source=await readFile(new URL('assets/mapping-code.py',root),'utf8');
 assert.equal(data.codeParts.join(''),source);
 assert.ok(source.startsWith('# 1)'));
 assert.ok(source.includes("savefig('24_class_mapping_before_after')"));
 assert.ok(!source.includes('outputId'));
});
test('กราฟต้นฉบับเป็น PNG และอยู่ใน Build',async()=>{
 const a=await readFile(new URL('assets/class-mapping.png',root));
 const b=await readFile(new URL('dist/assets/class-mapping.png',root));
 assert.equal(a.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.deepEqual(a,b);
 assert.equal(a.readUInt32BE(16),1860);
 assert.equal(a.readUInt32BE(20),694);
});
test('บทใหม่คงโค้ดต้นฉบับครบ และส่วนย่อย Clean ชี้ช่วง A–D ถูกต้อง',async()=>{
 for(const [id,c] of Object.entries(data.chapters)){
  const source=await readFile(new URL('assets/'+c.codeFile,root),'utf8');
  assert.equal(c.codeParts.join(''),source,id);
  assert.ok(c.quiz.length>=4,id);
  assert.ok(c.input&&c.output&&c.recap,id);
 }
 for(const suffix of ['a','b','c','d']){
  const c=data.chapters['2.9-'+suffix];
  assert.ok(c.partIndices.some(i=>c.codeParts[i].includes('ขั้น '+suffix.toUpperCase())),suffix);
 }
});
test('ยอด action ที่ถอดจาก Saved Output สมดุล และไม่รวมคู่ภาพเป็นจำนวนไฟล์',()=>{
 const rows=data.chapters['2.9-c'].cleanRows;
 assert.equal(rows.reduce((sum,r)=>sum+r[1],0),3002);
 assert.equal(16417-rows.reduce((sum,r)=>sum+r[1],0),13415);
 assert.equal(rows.find(r=>r[0]==='remove_exact_dup')[1],1467);
 assert.equal(rows.find(r=>r[0]==='remove_cross_md5')[1]+rows.find(r=>r[0]==='remove_cross_phash')[1],1300);
});
test('บทใหม่แสดงโค้ด/หลักฐาน และแยกกราฟกับ Log โดยไม่แต่งกราฟ 2.9',()=>{
 const e=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 for(const [id,c] of Object.entries(data.chapters)){
  const html=renderChapter(c,id,e);
  assert.ok(!html.includes('undefined'),id);
  assert.ok(html.includes('data-chapter-copy'),id);
  if(id.startsWith('2.9')){assert.ok(!html.includes('data-graph='),id);assert.ok(html.includes('remove_exact_dup'),id);}
  else assert.ok(html.includes('data-graph='),id);
 }
 const c={...data.chapters['2.5'],intro:'<img src=x onerror=bad()>'};
 assert.ok(renderChapter(c,'2.5',e).includes('&lt;img'));
});
test('กราฟ pHash และกลุ่มเป็น PNG ต้นฉบับที่คัดลอกไป Build ครบ',async()=>{
 for(const name of ['phash','clusters']){
  const a=await readFile(new URL('assets/'+name+'.png',root));
  const b=await readFile(new URL('dist/assets/'+name+'.png',root));
  assert.equal(a.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.deepEqual(a,b);
 }
});

// ---------- v0.3: หลักฐานและโค้ดจาก Notebook ----------
const nb=data.notebook;
const sha=b=>createHash('sha256').update(b).digest('hex');
const ids=data.groups.flatMap(g=>g.topics).map(t=>t.id);
test('ทุกหัวข้อจับคู่กับ Cell จริง และกราฟอยู่ถูก Cell (ตรวจจากชื่อ savefig ในโค้ด)',()=>{
 for(const id of ids){assert.ok(nb.topics[id]?.cells.length,id);}
 const expect={'1.1':['tT5xxeIciU3o','01_overview'],'1.2':['Hd-HPl9BijMi','12_corrupt_files'],'1.3':['LDB5bz1pinMb','14_color_mode'],'1.4':['EOqr1K79iw_d','10_classes_per_source'],'1.5':['Z5FW-hrqi-HA','15_samples_per_class'],'1.6':['rUTyk5BTjI5Q','17_dup_types'],'s1-6':['7nFGCS6Hm0nP','20_cross_class_pairs'],'s1-7':['gOCAsZrXnC1p','18_dup_source_overlap'],
  '2.1':['VmBlpdWpoHyI','20_class_name_spelling'],'2.2':['U8NIzOVYowQz','23_compare_derm_bact'],'2.3':['ZAG_hpYEo-am','24_class_mapping_before_after'],'2.4':['kcwSTpxZg4Jm','25_dup_exact'],'2.5':['Mx0JD1FCkICx','26_phash_distance'],'2.6':['jjWc2Nu0kU60','29_clusters'],'2.7':['ouTiVKUplPQX','30_dedup_result'],
  '2.9-a':['NOoAYz0d2yU_','removal_log.csv'],'2.10':['zrHjzyqW26nu','36_remaining_cross_pairs'],'3.1':['qj7S5-JjZoKA','final_manifest.csv'],'3.2':['aoRrHGORaL2p','30_class_before_after'],'3.3':['KUAheCalbHlI','640'],'3.4':['-kphRG8xfkoQ','33_samples_after_clean'],'3.5':['irGcx0lgf2-I','eda_after_clean_summary.csv'],'4.1':['8iCz27jogTUQ','ZIP_STORED'],'4.2':['DvCxGlA-gow4','testzip']};
 for(const [id,[cell,mark]] of Object.entries(expect)){const t=nb.topics[id];assert.equal(t.cells[0].id,cell,id);assert.ok(t.cells.map(c=>c.code).join('').includes(mark),id+' '+mark);}
 for(const id of ['s0-0','s0-1','s0-2','s0-3','s0-4','s0-5'])assert.ok(nb.topics[id].cells.length>=1);
 for(const id of ids)for(const [d] of nb.topics[id].deps)assert.ok(ids.includes(d),id+' dep '+d);
});
test('โค้ดเต็มไม่ตกหล่น: Hash ตรงต้นฉบับ แยกช่วงแล้วต่อกลับได้ และไฟล์ดาวน์โหลดมีทุก Cell',async()=>{
 for(const [id,t] of Object.entries(nb.topics)){
  const py=await readFile(new URL(`dist/code/${id}.py`,root),'utf8');
  assert.equal(py,combinedCode(id,t,nb.source.file),id);
  for(const c of t.cells){
   if(!c.masked)assert.equal(sha(c.code),c.sourceSha,id+' '+c.id);
   assert.equal(c.parts.join(''),c.code,id);
   assert.ok(py.includes(c.code),id);
  }
 }
 const p=nb.topics['2.5'].cells[0].code;
 assert.ok(p.includes('!pip -q install imagehash')&&p.includes("# show_pairs(newc[newc.dist >= 5]); savefig('28_samples_dist_5_6')"));
 assert.ok(nb.topics['2.9-a'].cells[0].code.includes('assert final.md5.is_unique'));
});
test('ไฟล์กราฟครบ เป็น PNG ต้นฉบับ ไม่ซ้ำ และคัดลอกไป Build',async()=>{
 const figs=Object.entries(nb.topics).flatMap(([id,t])=>t.outputs.filter(o=>o.kind==='figure').map(o=>[id,o]));
 assert.equal(figs.length,21);
 const seen=new Map();
 for(const [,o] of figs){
  const a=await readFile(new URL(o.src,root)),b=await readFile(new URL('dist/'+o.src,root));
  assert.equal(a.subarray(0,8).toString('hex'),'89504e470d0a1a0a',o.src);
  assert.equal(sha(a),o.sha256,o.src);assert.deepEqual(a,b);
  assert.equal(a.readUInt32BE(16),o.width);assert.equal(a.readUInt32BE(20),o.height);
  assert.ok(o.width>=400,'ภาพเล็กเกินไป '+o.src);
  if(seen.has(o.sha256))assert.equal(seen.get(o.sha256),o.src);seen.set(o.sha256,o.src);
 }
 const files=(await readdir(new URL('assets/colab/',root),{recursive:true})).filter(f=>f.endsWith('.png'));
 const hashes=await Promise.all(files.map(async f=>sha(await readFile(new URL('assets/colab/'+f.split('\\').join('/'),root)))));
 assert.equal(new Set(hashes).size,hashes.length,'มี Asset ซ้ำ');
 for(const legacy of ['class-mapping.png','phash.png','clusters.png'])assert.ok(figs.some(([,o])=>o.src==='assets/'+legacy),legacy);
});
test('ภาพตัวอย่างสุนัขเผยแพร่ครบตามที่ยืนยันสิทธิ์ และไม่มีค่าลับในข้อมูลเว็บ',async()=>{
 const w=Object.values(nb.topics).flatMap(t=>t.withheld);
 assert.equal(w.length,0);
 const n=(id,c)=>nb.topics[id].outputs.filter(o=>o.kind==='figure'&&o.cell===c).length;
 assert.equal(n('1.5','Z5FW-hrqi-HA'),1);assert.equal(n('2.2','U8NIzOVYowQz'),3);assert.equal(n('3.4','-kphRG8xfkoQ'),1);
 const raw=JSON.stringify(data);
 assert.ok(!/shortcut-targets-by-id\/(?!\*\*\*)/.test(raw));
 assert.ok(!/ghp_[A-Za-z0-9]{16}|hf_[A-Za-z0-9]{16}|sk-[A-Za-z0-9]{20}/.test(raw));
 assert.ok(nb.masked.length>=1&&nb.masked.every(m=>!('value' in m)));
 assert.ok(!raw.includes('<script'),'ไม่ควรมี Script จาก Output');
});
test('ทุกหน้าหัวข้อมีปุ่มดูโค้ดทั้งหมด คัดลอก ดาวน์โหลด และ escape ข้อความจาก Output',()=>{
 const e=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 for(const id of ids){
  const t=nb.topics[id];
  const html=data.topicContent[id]?renderTopicPage(id,data.topicContent[id],t,e,x=>x):renderFullCode(id,t,e)+renderEvidence(id,t,e,{skipFigures:true});
  assert.ok(html.includes('data-copy-all'),id);assert.ok(html.includes(`code/${id}.py`),id);
  assert.ok(!html.includes('undefined'),id);
  if(data.topicContent[id]){
   for(const o of t.outputs.filter(o=>o.kind==='figure')){assert.ok(data.topicContent[id].figures?.[`${o.cell}#${o.index}`],'ไม่มีคำอธิบายกราฟ '+id);assert.ok(html.includes(o.src),id);}
   assert.ok(html.includes('ดูโค้ดแยกช่วงพร้อมคำอธิบาย'),id);
  }
 }
 const bad={...nb.topics['1.2'],outputs:[{cell:'Hd-HPl9BijMi',index:0,kind:'text',text:'<img src=x onerror=alert(1)>'},{cell:'Hd-HPl9BijMi',index:1,kind:'table',head:[['<b>x</b>']],rows:[['<script>1</script>','2']]}]};
 const h=renderEvidence('1.2',bad,e,{});
 assert.ok(!h.includes('<img src=x')&&!h.includes('<script>')&&h.includes('&lt;script&gt;'));
});
test('2.9 A–D แบ่ง Output ของ Cell เดียวกันตามขั้น และ 2.10 ไม่มีกราฟเพราะไม่พบคู่',()=>{
 const t=s=>nb.topics['2.9-'+s].outputs.map(o=>o.index);
 assert.deepEqual(t('a'),[1]);assert.deepEqual(t('b'),[1,2]);assert.deepEqual(t('c'),[3,5,6]);assert.deepEqual(t('d'),[7,8]);
 assert.ok(nb.topics['2.9-d'].outputs.some(o=>o.kind==='table'&&o.rows.some(r=>r.includes('13415'))));
 assert.equal(nb.topics['2.10'].outputs.filter(o=>o.kind==='figure').length,0);
 assert.ok(nb.topics['2.10'].outputs.some(o=>o.text?.includes('0 คู่')));
});

// ---------- v0.4: Part 2 (Notebook รอบเพิ่ม Dataset) แยกจาก Part 1 ----------
const p2=data.part2;
test('Part 2 มีข้อมูลแยก: Notebook คนละไฟล์ หัวข้อครบ และทุกหัวข้อมีคำอธิบายกับโค้ด',()=>{
 assert.equal(p2.source,'เพิ่มDermatitis_.ipynb');
 assert.notEqual(p2.notebook.source.sha256,data.notebook.source.sha256);
 const ids=p2.groups.flatMap(g=>g.topics).map(t=>t.id);
 assert.deepEqual(ids,['a1','a2','a3','a4','a5','b1','b2','b3','b4','b5','c1','c2','c3','c4','c5','d1']);
 for(const id of ids){assert.ok(p2.notebook.topics[id]?.cells.length,id);assert.ok(p2.topicContent[id]?.lead,id);for(const [d] of p2.notebook.topics[id].deps)assert.ok(ids.includes(d),id+' dep '+d);}
 assert.equal(new Set(ids).size,ids.length);
});
test('Part 2 จับคู่ Cell ถูกต้อง (ตรวจจากโค้ดและตัวเลขใน Output)',()=>{
 const code=id=>p2.notebook.topics[id].cells.map(c=>c.code).join('\n');
 const out=id=>JSON.stringify(p2.notebook.topics[id].outputs);
 const expect={a1:['Wh9BTQmUayJ2','NEW_ZIP'],a2:['FsgqoKYCciPV','inspect_zip'],a3:['5vENB-qGc0DK','PHASH_THRESHOLD = 6'],a5:['RMpoYbMgeqdX','13570'],b2:['UDAMKgCNhCtG','read_inventory'],b3:['c-kFFM-ehKZV','THRESHOLD = 6'],c1:['tm6OBVMfkc9J','DHASH_THRESHOLD = 10'],c3:['6Z3h0aJIkr7I','imagehash.dhash'],c5:['sW0eURACp_04','15587'],d1:['VSgqxxQDqvgy','NewAdd5:23AM']};
 for(const [id,[cell,mark]] of Object.entries(expect)){assert.ok(p2.notebook.topics[id].cells.some(c=>c.id===cell),id);assert.ok(code(id).includes(mark),id+' '+mark);}
 assert.ok(out('a3').includes('534')&&out('a3').includes('155'));
 assert.ok(out('c5').includes('15587'));
 assert.ok(out('d1').includes('15587')&&out('d1').includes('2272'));
});
test('Part 2 ไม่ใช้กราฟของ Part 1 และภาพคู่ 30 ภาพเผยแพร่ครบพร้อมคำอธิบาย',async()=>{
 const figs=Object.values(p2.notebook.topics).flatMap(t=>t.outputs.filter(o=>o.kind==='figure'));
 for(const f of figs)assert.ok(f.src.startsWith('assets/colab-part2/'),f.src);
 const w=Object.values(p2.notebook.topics).flatMap(t=>t.withheld);
 assert.equal(w.length,0);
 assert.equal(figs.length,30);
 for(const id of ['a4','b4','c4']){const fs=p2.notebook.topics[id].outputs.filter(o=>o.kind==='figure');assert.equal(fs.length,10,id);for(const f of fs){assert.ok(p2.topicContent[id].figures[`${f.cell}#${f.index}`],id);const b=await readFile(new URL(f.src,root));assert.equal(sha(b),f.sha256);assert.deepEqual(b,await readFile(new URL('dist/'+f.src,root)));}}
 const p1figs=new Set(Object.values(data.notebook.topics).flatMap(t=>t.outputs.filter(o=>o.kind==='figure').map(o=>o.sha256)));
 assert.ok(figs.every(f=>!p1figs.has(f.sha256)));
});
test('Part 2 ไม่นำตัวเลขผลของ Part 1 มาเป็นผล และระบุว่ารอข้อมูลเมื่อ Notebook ไม่ได้บันทึก',async()=>{
 const text=JSON.stringify(p2.topicContent);
 for(const n of ['16,417','16,182','13,139','1,535'])assert.ok(!text.includes(n),'พบตัวเลข Part 1: '+n);
 assert.ok(text.includes('รอข้อมูลจาก Notebook รอบใหม่'));
 const app=await readFile(new URL('app.js',root),'utf8');
 assert.ok(app.includes("doopet-read-v1")&&app.includes("doopet-read-part2-v1"),'สถานะอ่านแล้วแยกคีย์');
 assert.ok(app.includes('#/part-2/step/'));
});
test('Part 2 หน้าแสดงโค้ดทั้งหมด ลิงก์ดาวน์โหลดและ Dependency อยู่ใน Part 2 และไฟล์ .py ครบ',async()=>{
 const e=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const ctx={codeBase:'code/part-2/',stepHref:id=>'#/part-2/step/'+id};
 for(const g of p2.groups)for(const t of g.topics){
  const n=p2.notebook.topics[t.id];
  const html=renderTopicPage(t.id,p2.topicContent[t.id],n,e,x=>x,ctx);
  assert.ok(html.includes(`code/part-2/${t.id}.py`),t.id);
  assert.ok(!html.includes('href="#/step/'),'ลิงก์ Dependency หลุดไป Part 1: '+t.id);
  assert.ok(!html.includes('undefined'),t.id);
  assert.ok(html.includes('data-copy-all'),t.id);
  const py=await readFile(new URL(`dist/code/part-2/${t.id}.py`,root),'utf8');
  assert.equal(py,combinedCode(t.id,n,p2.notebook.source.file));
  for(const c of n.cells){assert.equal(sha(c.code),c.sourceSha,t.id);assert.ok(py.includes(c.code));}
 }
});
test('ตาราง MultiIndex (rowspan) แปลงแล้วคอลัมน์ไม่เลื่อน',()=>{
 for(const nbk of [data.notebook,data.part2.notebook])for(const t of Object.values(nbk.topics))for(const o of t.outputs.filter(o=>o.kind==='table')){
  const w=Math.max(...o.head.map(r=>r.length),...o.rows.map(r=>r.length));
  assert.ok(o.rows.every(r=>r.length===w),'แถวยาวไม่เท่ากัน '+o.cell);
 }
 const c3=data.part2.notebook.topics.c3.outputs.find(o=>o.kind==='table');
 assert.deepEqual(c3.rows.find(r=>r[0]==='dermatitis'&&r[1]==='Folder'),['dermatitis','Folder','0','86','699','0']);
});
