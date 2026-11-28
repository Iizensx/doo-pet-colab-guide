import { renderChapter } from './chapter-view.js';
import { renderEvidence, renderNotes, renderFullCode, renderTopicPage, combinedCode } from './section-view.js';
const $ = (q) => document.querySelector(q);
const escape = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Part 1 = เตรียม Dataset รอบแรก (#/ และ #/step/<id> เดิม) · Part 2 = เพิ่ม Dataset และ EDA รอบใหม่ (#/part-2 และ #/part-2/step/<id>)
const PARTS = {
 '1': { base: '#/', step: '#/step/', readKey: 'doopet-read-v1', label: 'Part 1', name: 'เตรียม Dataset รอบแรก', codeBase: 'code/' },
 '2': { base: '#/part-2', step: '#/part-2/step/', readKey: 'doopet-read-part2-v1', label: 'Part 2', name: 'เพิ่ม Dataset และ EDA รอบใหม่', codeBase: 'code/part-2/' },
};
let part = '1';
const PX = () => PARTS[part];
const link = (t) => PX().step + encodeURIComponent(t.id);
let data, topics = [], current, searchQuery = '';
const loadRead = (key) => { try { const saved=JSON.parse(localStorage.getItem(key)||'[]'); if(Array.isArray(saved)) return new Set(saved.filter(x=>typeof x==='string')); } catch {} return new Set(); };
const reads = { '1': loadRead(PARTS['1'].readKey), '2': loadRead(PARTS['2'].readKey) };
let read = reads['1'];
const partData = () => part === '2' ? data.part2 : data;
function setPart(p){ part = p; read = reads[p]; topics = partData().groups.flatMap(g=>g.topics); document.body.classList.toggle('part-2', p==='2'); }
const num = n => n.toLocaleString('en-US');
const badge = (t) => `<span class="badge ${t.full?'':'outline'}">${t.full?'บทละเอียด':'หน้าสรุป'}</span>`;
const titleOf = (id) => topics.find(t=>t.id===id)?.title || id;
const nbOf = (id) => partData().notebook?.topics?.[id];
const ctxOf = () => ({ codeBase: PX().codeBase, stepHref: (id) => PX().step + encodeURIComponent(id) });
function extras(t){const n=nbOf(t.id);if(!n)return '';return renderEvidence(t.id,n,escape,{skipFigures:true,kicker:'หลักฐานเพิ่มเติมจาก Colab',heading:'ตาราง / ข้อความที่บันทึกใน Cell นี้'})+renderNotes(n,escape)+renderFullCode(t.id,n,escape,titleOf,ctxOf());}
// สีประจำหมวดของ Sidebar: เตรียมข้อมูล / 1 EDA / 2 Clean (2A 2B 2D) / 3 EDA หลัง Clean / 4 ส่งออก
const navCat = (title) => /^1\./.test(title) ? 'eda' : /^2/.test(title) ? 'clean' : /^3\./.test(title) ? 'after' : /^4\./.test(title) ? 'export' : 'prep';
function nav() {
  const box=$('#nav'), keep=box.scrollTop;
  const q=searchQuery.toLowerCase();
  document.querySelectorAll('[data-part]').forEach(a=>{const on=a.dataset.part===part;a.classList.toggle('active',on);on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');});
  $('#part-status').textContent=`กำลังอ่าน ${PX().label} · ${PX().name}`;
  box.innerHTML = `<a class="nav-home ${!current?'active':''}" href="${PX().base}" ${!current?'aria-current="page"':''}>ภาพรวม Timeline · ${PX().label}</a>` + partData().groups.map(g=>{
    const ts=g.topics.filter(t=>`${t.title} ${t.method} ${t.output}`.toLowerCase().includes(q));
    return ts.length ? `<section class="nav-box cat-${g.cat||navCat(g.title)}" aria-label="${escape(g.title)}"><p class="nav-group">${escape(g.title)}</p>`+ts.map(t=>`<a class="nav-topic ${current?.id===t.id?'active':''}" href="${link(t)}" ${current?.id===t.id?'aria-current="page"':''}><span class="nav-title">${escape(t.title)}</span>${t.full?'<small>หลักฐาน · โค้ด · ซ้อมตอบ</small>':''}${read.has(t.id)?'<small class="nav-read">✓ อ่านแล้ว</small>':''}</a>`).join('')+'</section>' : '';
  }).join('');
  if (searchQuery && !topics.some(t=>`${t.title} ${t.method} ${t.output}`.toLowerCase().includes(q))) box.insertAdjacentHTML('beforeend',`<p class="empty">ไม่พบหัวข้อใน ${PX().label} ลองคำว่า ${part==='2'?'pHash หรือ ZIP':'MD5 หรือคลาส'}</p>`);
  box.scrollTop=keep;
  placeTab();
}
// แท็บ Active ที่ยื่นออกนอก Sidebar: วาดบนชั้น Overlay (aria-hidden, ไม่ใช่ลิงก์) นอก Scroll Container จึงไม่ถูก overflow ตัด
// ตำแหน่งตามแถว Active จริง และตัดให้อยู่ในช่วงที่ #nav มองเห็น
const wideNav = () => matchMedia('(min-width:761px)').matches;
function placeTab(){
  const tab=$('#nav-tab'), a=$('#nav .nav-topic.active, #nav .nav-home.active');
  if(!tab) return;
  tab.classList.remove('focus');
  if(!a || !wideNav()){tab.hidden=true;return;}
  const r=a.getBoundingClientRect(), n=$('#nav').getBoundingClientRect(), side=$('#sidebar').getBoundingClientRect();
  const cut=(x)=>Math.max(0,Math.round(x));
  const top=cut(n.top-r.top), bottom=cut(r.bottom-n.bottom);
  if(top+bottom>=r.height-2){tab.hidden=true;return;}
  const width=Math.round(side.right-r.left+22);
  tab.className='nav-tab '+(a.closest('.nav-box')?.className.match(/cat-\w+/)?.[0]||'cat-home')+(document.activeElement===a?' focus':'');
  tab.innerHTML=a.innerHTML;
  Object.assign(tab.style,{left:r.left+'px',top:r.top+'px',width:width+'px',height:r.height+'px',paddingRight:(width-r.width+10)+'px',clipPath:`inset(${top}px -14px ${bottom}px -6px)`});
  tab.hidden=false;
}
function showActive(){
  const a=$('#nav .active'), n=$('#nav');
  if(!a) return;
  const r=a.getBoundingClientRect(), b=n.getBoundingClientRect();
  if(r.bottom<b.top || r.top>b.bottom) a.scrollIntoView({block:'center'});
  placeTab();
}
function closeMenu(){document.body.classList.remove('nav-open');$('#menu').setAttribute('aria-expanded','false');$('#shade').hidden=true;}
function source(){if(part==='2')return `<div class="source-box">${PX().label} · ต้นฉบับ: ${escape(data.part2.source)} (Notebook รอบใหม่)<br>ตรวจเนื้อหา ${data.part2.updated} · ตัวเลขเป็น Saved Output ไม่ได้รัน Dataset ใหม่ · ทุก Cell ใน Notebook นี้ไม่มีเลขลำดับการรัน (execution_count ว่าง) จึงยืนยันลำดับการรันจริงไม่ได้<br><a href="docs/notebook-mapping-part2.md" download>รายการจับคู่หัวข้อ → Cell</a></div>`;return `<div class="source-box">${PX().label} · ต้นฉบับ: ${escape(data.source)}<br>ตรวจเนื้อหา ${data.updated} · ผลตัวเลขและกราฟเป็น Saved Output ไม่ได้รัน Dataset ใหม่<br><a href="docs/content-outline.md" download>ดาวน์โหลดโครงเนื้อหา Markdown</a> · <a href="docs/website-spec.md" download>โครงสร้างเว็บ</a></div>`;}
// ความต่อเนื่อง 3 ช่วง: ตัวเลขแต่ละการ์ดมาจาก Notebook ของ Part นั้นเท่านั้น และไม่มีข้อมูลผลทดลองโมเดลใน Notebook ที่ได้รับ
function continuity(){
  const step=(n,href,head,body,on)=>`<${href?'a':'div'} class="journey-step ${on?'on':''}" ${href?`href="${href}"`:''} ${on?'aria-current="true"':''}><span class="journey-num">${n}</span><strong>${head}</strong><span>${body}</span></${href?'a':'div'}>`;
  return `<section class="journey" aria-label="ความต่อเนื่องของงาน"><div class="section-title"><h2>งานต่อเนื่องกันอย่างไร</h2><span>Part 1 → ทดลองโมเดล → Part 2</span></div><div class="journey-row">${step(1,'#/','Part 1 · เตรียม Dataset รอบแรก','รวม 5 แหล่ง EDA จัดคลาส Clean และส่งออก ZIP · ตัวเลขดูใน Part 1',part==='1')}<span class="journey-arrow" aria-hidden="true">→</span>${step(2,'','ทดลองโมเดล','ผลการทดลองไม่อยู่ใน Notebook ที่ได้รับ · <em>รอข้อมูลจาก Notebook รอบใหม่</em>',false)}<span class="journey-arrow" aria-hidden="true">→</span>${step(3,'#/part-2','Part 2 · เพิ่ม Dataset และ EDA รอบใหม่','ตรวจภาพใหม่ซ้ำกับชุดเดิม แล้วเพิ่มเข้า ZIP · ตัวเลขดูใน Part 2',part==='2')}</div></section>`;
}
function home2(){
  const all=topics.length, done=topics.filter(t=>read.has(t.id)).length;
  const descs=['เพิ่มเฉพาะ Dermatitis จาก images.zip หลังตรวจว่าไม่ซ้ำกับชุดเดิม','รอบทดลองตรวจภาพจาก Roboflow COCO/Folder ด้วย pHash ≤ 6 (ผลไม่ได้นำไปรวม)','ตรวจใหม่ด้วย pHash ≤ 5 + dHash ≤ 10 แล้วรวมภาพเข้า ZIP','นับจำนวนภาพต่อคลาสใน ZIP สุดท้าย'];
  $('#main').innerHTML=`<section class="hero part2-hero"><p class="eyebrow">DOO-PET / PART 2 · หลังทดลองโมเดล</p><h1>เพิ่ม Dataset<br>และตรวจข้อมูลรอบใหม่</h1><p class="lead">กลับมาหาภาพเพิ่ม ตรวจว่าภาพใหม่ซ้ำหรือคล้ายกับชุดเดิมหรือไม่ แล้วรวมเฉพาะภาพที่ผ่านเข้า Dataset ตัวเลขทั้งหมดในส่วนนี้มาจาก Notebook รอบใหม่ แยกจาก Part 1</p><div class="hero-bottom"><a class="button primary" href="${link(topics[0])}">เริ่มอ่าน Part 2</a><a class="button secondary" href="${PX().step}c3">ไปที่การตรวจซ้ำรอบสุดท้าย (C3)</a></div></section>
  <div class="facts"><div class="fact"><strong>13,570</strong><span>ภาพหลังรอบ A (A5)</span></div><div class="fact"><strong>+2,017</strong><span>ภาพที่เพิ่มในรอบ C (C5)</span></div><div class="fact"><strong>15,587</strong><span>ภาพใน ZIP สุดท้าย (D1)</span></div></div>
  <div class="facts"><div class="fact"><strong>${partData().groups.length}</strong><span>ช่วงงานใน Part 2</span></div><div class="fact"><strong>${all}</strong><span>หัวข้อใน Part 2</span></div><div class="fact"><strong>${done}/${all}</strong><span>อ่านแล้ว (นับแยกจาก Part 1)</span></div></div>
  <div class="note warning">ภาพคู่เปรียบเทียบ 30 ภาพ (A4, B4, C4) เป็นภาพจาก Output จริง ใช้ตรวจด้วยตา Notebook ไม่ได้บันทึกผลตรวจของแต่ละคู่ · ผลทดลองโมเดลและเหตุผลที่ต้องเพิ่มข้อมูล: <strong>รอข้อมูลจาก Notebook รอบใหม่</strong></div>
  ${continuity()}
  <div class="section-title"><h2>Timeline ของ Part 2</h2><span>เรียงตามลำดับ Cell ใน Notebook</span></div><div class="timeline">${partData().groups.map((g,i)=>`<section class="timeline-card cat-${g.cat}"><span class="chapter-mark">${'ABCD'[i]}</span><div><h3>${escape(g.title)}</h3><p>${descs[i]||''}</p><div class="topic-links">${g.topics.map(t=>`<a class="${t.full?'featured':''}" href="${link(t)}">${escape(t.title)}</a>`).join('')}</div></div></section>`).join('')}</div>${source()}`;
}
function home(){
  if(part==='2')return home2();
  const all=topics.length, done=topics.filter(t=>read.has(t.id)).length;
  $('#main').innerHTML=`<section class="hero"><p class="eyebrow">DOO-PET / DATA PREPARATION</p><h1>เข้าใจทุกขั้นตอน<br>จากข้อมูลดิบสู่ Dataset พร้อมใช้</h1><p class="lead">คู่มือ Colab ที่เรียงงานให้เป็นเรื่องเดียวกัน เลือกอ่านทีละขั้น ดูเหตุผล ผลลัพธ์ และเปิดโค้ดเฉพาะส่วนที่อยากเข้าใจ</p><div class="hero-bottom"><a class="button primary" href="#/step/2.3">เปิดบทตัวอย่าง 2.3</a><a class="button secondary" href="#/step/${encodeURIComponent(topics[0].id)}">เริ่มอ่านตาม Timeline</a></div></section>
  <div class="facts"><div class="fact"><strong>${data.groups.length}</strong><span>หมวดการทำงาน</span></div><div class="fact"><strong>${all}</strong><span>หัวข้อในคู่มือ</span></div><div class="fact"><strong>${done}/${all}</strong><span>หัวข้อที่อ่านแล้ว</span></div></div>
  <div class="note">ทุกหัวข้อมี <strong>กราฟ/ตารางจริงจาก Colab</strong> (ถ้า Cell นั้นมีผลลัพธ์) และปุ่ม <strong>ดูโค้ดทั้งหมดของส่วนนี้</strong> · บทที่อธิบายละเอียดที่สุด: 1.6 MD5 · 2.3 จัดคลาส · 2.4 · 2.5 pHash · 2.6 สร้างกลุ่ม · 2.7 · 2.9 Clean A–D · ${topics.filter(t=>t.full).length}/${topics.length} หัวข้อเป็นบทละเอียด</div>
  ${continuity()}<div class="section-title"><h2>Timeline ของงานที่ทำ</h2><span>เลือกหมวด หรือเปิดหัวข้อย่อยได้ทันที</span></div><div class="timeline">${data.groups.map((g,i)=>`<section class="timeline-card"><span class="chapter-mark">${i+1}</span><div><h3>${escape(g.title)}</h3><p>${['รับข้อมูล เก็บที่มา และเตรียมเครื่องมือก่อนสำรวจ','สำรวจคุณภาพ ขนาด คลาส และภาพซ้ำก่อนตัดสินใจ','จัดชื่อและขอบเขตคลาสให้ใช้ร่วมกันได้','แยกไฟล์เหมือน ภาพคล้าย และกลุ่มที่ข้ามคลาส','ลงมือย้ายภาพ พร้อมตรวจและบันทึกเหตุผล','สำรวจชุดที่เหลือและเทียบก่อน–หลัง','ส่งต่อภาพพร้อม Manifest และตรวจความครบ'][i]}</p><div class="topic-links">${g.topics.map(t=>`<a class="${t.full?'featured':''}" href="${link(t)}">${escape(t.title)}</a>`).join('')}</div></div></section>`).join('')}</div>${source()}`;
}
function pager(t){const i=topics.indexOf(t);return `<nav class="pager" aria-label="อ่านหัวข้อถัดไป">${i>0?`<a href="${link(topics[i-1])}"><small>หัวข้อก่อนหน้า</small>${escape(topics[i-1].title)}</a>`:'<span></span>'}${i<topics.length-1?`<a href="${link(topics[i+1])}"><small>หัวข้อถัดไป</small>${escape(topics[i+1].title)}</a>`:`<a href="${PX().base}">กลับ Timeline ${PX().label}</a>`}</nav>`;}
function title(t){return `<div class="breadcrumb"><span class="part-chip part-${part}">${PX().label}</span> <a href="${PX().base}">Timeline</a> / ${escape(partData().groups[t.group].title)}</div><div class="page-meta">${badge(t)}<span>ระดับเนื้อหา: ${escape(t.level)}</span><button class="read-mark" data-read="${escape(t.id)}" aria-pressed="${read.has(t.id)}">${read.has(t.id)?'✓ อ่านแล้ว':'ทำเครื่องหมายอ่านแล้ว'}</button></div><h1>${escape(t.title)}</h1>`;}
function overview(t){
 const more={
  '2.5':'ระยะ pHash คือจำนวนบิตที่ต่างกัน ยิ่งน้อยยิ่งคล้าย เกณฑ์ 4/6 เป็นค่าที่โครงการกำหนด ไม่ใช่มาตรฐานสากล และไม่ใช่คะแนนความมั่นใจโรค',
  '2.6':'A คล้าย B และ B คล้าย C จะถูกเชื่อมเป็นกลุ่มเดียวกัน แม้ A กับ C อาจไม่ได้คล้ายถึงเกณฑ์โดยตรง group6 ไม่ใช่ dog_id หรือ case_id',
  '2.7':'final ในขั้นนี้ยังเป็นชุดชั่วคราว ขั้น 2.9 ยังมีการกวาด pHash และตัดสำเนา MD5 เพิ่ม จึงต้องใช้ยอดหลัง Clean จริงในการส่งออก',
  '2.10':'pHash ตรวจเฉพาะภาพที่มี Hash ในแคช ไม่ใช่คำนวณใหม่จากทุกไฟล์ ข้อความเก่าเรื่องข้าม Bucket ไม่ตรงกับ 2.5 ฉบับที่เทียบทุกคู่แล้ว',
  '3.1':'before ในขั้นนี้โหลดจาก inventory_mapped.csv เป็นข้อมูลก่อน Clean ซึ่งต่างจากตัวแปร before ที่ใช้เป็นตารางกราฟใน 2.3'
 };
 $('#main').innerHTML=title(t)+`<p class="lead">อ่านหน้าที่ เครื่องมือ และสิ่งที่ต้องส่งต่อของขั้นนี้ ก่อนเปิดรายละเอียดใน Notebook</p><section class="panel"><p class="mini-heading">ทำอะไร / ใช้อะไร</p><h2>ใจความสำคัญของขั้นนี้</h2><p>${escape(t.method)}</p></section><section class="panel"><p class="mini-heading">ผลลัพธ์ / ข้อมูลส่งต่อ</p><h2>ได้อะไรจากขั้นนี้</h2><p>${escape(t.output)}</p></section>${more[t.id]?`<div class="note warning">${escape(more[t.id])}</div>`:''}<details><summary>ซ้อมอธิบายขั้นนี้</summary><div class="detail-body"><p>ลองตอบโดยไม่เปิด Notebook: ขั้นนี้ทำเพื่ออะไร ใช้ข้อมูลจากไหน และรู้ได้อย่างไรว่าทำถูก?</p><p>ใช้ใจความด้านบนเป็นแนวตอบ แล้วอธิบายสิ่งที่ส่งต่อด้วยชื่อไฟล์หรือตัวแปรจริง</p></div></details><div class="note">หน้านี้เป็นสรุปตามต้นฉบับ ยังไม่ได้แนบกราฟและโค้ดเต็มของขั้นนี้ เปิด <a href="#/step/2.3"><strong>บทต้นแบบ 2.3</strong></a> เพื่อดูรูปแบบบทละเอียด</div>${source()}${pager(t)}`;
}
function table(filter='all'){
 const rows=data.rows.filter(r=>filter==='all'||r[2]===filter);
 $('#mapping-body').innerHTML=rows.map(([old,next,act,n,why])=>`<tr><td>${escape(old)}</td><td>${next?escape(next):'—'}</td><td><span class="action ${act}">${act.toUpperCase()}</span></td><td>${num(n)}</td><td>${escape(why)}</td></tr>`).join('');
 $('#mapping-count').textContent=`แสดง ${rows.length} ชื่อ · ${num(rows.reduce((s,r)=>s+r[3],0))} ไฟล์ · จำนวน ณ ขั้น Mapping ยังไม่ตัดภาพซ้ำ`;
}
const questions=[
 ['ทำไมต้องปรับการสะกดก่อนรวมคลาส?','การปรับตัวพิมพ์ ขีด และช่องว่างช่วยให้เทียบชื่อได้ แต่ยังไม่ใช่การตัดสินว่าคนละชื่อเป็นโรคเดียวกัน ต้องแยกการทำชื่อให้ตรงกับการกำหนดกลุ่มเป้าหมาย'],
 ['ทำไมรวม ringworm เข้า fungal_infection?','CLASS_MAP ของโครงการระบุว่า ringworm เป็นกลุ่มย่อยของ fungal infection จึงจัดเข้ากลุ่มเป้าหมายนี้ ต้องเตรียมเอกสารนิยามที่ใช้จริงประกอบ ไม่ใช้ภาพคล้ายเป็นเหตุผลเพียงอย่างเดียว'],
 ['ทำไมเก็บ dermatitis แยก?','โค้ดระบุว่าเป็นคำกว้าง จึงยังคงเป็นคลาสแยก แล้วจัดการภาพที่ซ้ำหรือคล้ายข้ามคลาสในขั้น 2B ไม่ได้รวมจากลักษณะภาพอย่างเดียว'],
 ['ทำไมตัด 3 คลาสเล็ก แทนที่จะ Augment?','เป็นขอบเขตที่โครงการเลือกจากจำนวนและความเพียงพอของข้อมูลต่อการประเมิน ภาพ Augment ไม่ได้เพิ่มตัวอย่างอิสระของสุนัขหรือเคสใหม่สำหรับ Validation/Test ไม่ใช่ข้อสรุปว่าแบ่งข้อมูลจำนวนน้อยไม่ได้ทางคณิตศาสตร์'],
 ['ขั้นนี้ Clean หรือลบไฟล์แล้วหรือยัง?','ยังไม่ย้ายไฟล์หรือคัดภาพซ้ำออกจริง เป็นการสร้างชื่อปลายทาง ธงตัดคลาส ตาราง และกราฟ ข้อมูล 16,182 เป็นหลังตัดคลาสตามแผน ส่วน 13,415 เป็น Saved Output หลัง Clean ขั้นถัดไป'],
 ['ภาพซ้ำข้ามคลาสพิสูจน์ว่าควรรวมคลาสหรือไม่?','บอกได้ว่า Dataset มี Label ขัดแย้ง แต่ยังไม่ยืนยันว่าคลาสใดถูกหรือควรรวม ต้องอาศัยนิยาม ขอบเขตโครงการ และหลักฐานที่ตรวจสอบได้']
];
function mapping(t){
 $('#main').innerHTML=title(t)+`<p class="lead">เปลี่ยนชื่อ Label จากหลายแหล่งให้เป็นกลุ่มเป้าหมายเดียวกัน กำหนดว่าจะคง รวม หรือตัด พร้อมบันทึกเหตุผลให้ตรวจสอบย้อนหลังได้</p>
 <div class="facts"><div class="fact"><strong>12 → 6</strong><span>ชื่อหลังปรับสะกด → คลาสเป้าหมาย</span></div><div class="fact"><strong>235</strong><span>ไฟล์ในคลาสที่กำหนดตัด</span></div><div class="fact"><strong>16,182</strong><span>ไฟล์ตามแผนหลังจัดคลาส ยังไม่ตัดซ้ำ</span></div></div>
 <div class="note">ตัวเลขและกราฟมาจากผลที่บันทึกใน Notebook · <strong>ขั้นนี้ยังไม่ย้ายไฟล์จริง</strong> และยังไม่ใช่ Dataset สุดท้าย 13,415 ภาพ</div>
 <section class="panel"><p class="mini-heading">ทำอะไร และทำไม</p><h2>ชื่อคลาสจากแต่ละแหล่งยังใช้ร่วมกันไม่ได้ทันที</h2><p>บางชื่อสะกดต่างกัน บางชื่อถูกจัดเป็นกลุ่มย่อยใน Mapping และบางคลาสมีตัวอย่างน้อย จึงต้องกำหนดขอบเขตให้ชัดก่อนตรวจภาพซ้ำด้วยชื่อคลาสใหม่</p><div class="flow"><div><strong>รับข้อมูล</strong>ok และ cls_norm จากการปรับชื่อและตรวจภาพ</div><div><strong>ตัดสินใจ</strong>CLASS_MAP ระบุชื่อใหม่ การกระทำ และเหตุผล</div><div><strong>ส่งต่อ</strong>grp / is_dropcls และ CSV สำหรับขั้น 2B</div></div></section>
 <section class="panel"><p class="mini-heading">ผลลัพธ์จริงจาก Colab</p><h2>ก่อนจัดคลาส เทียบหลังจัดคลาส</h2><button class="graph-frame" id="open-graph" aria-label="ขยายกราฟก่อนและหลังจัดคลาส"><img src="assets/class-mapping.png" alt="กราฟจริง: ก่อนจัดคลาส 12 ชื่อ 16,417 ไฟล์ หลังจัดคลาส 6 คลาส 16,182 ไฟล์ ตัด 235 ไฟล์" width="1860" height="694"><span>กดเพื่อขยายกราฟต้นฉบับ</span></button><p class="caption">24_class_mapping_before_after · ถอดภาพ PNG จาก Output ของ Cell 2.3 โดยตรง ไม่ได้วาดข้อมูลสมมติขึ้นใหม่</p><ul class="read-graph"><li><strong>แกนตั้ง</strong> คือชื่อคลาส <strong>แกนนอน</strong> คือจำนวนไฟล์ และแต่ละสีคือแหล่ง Dataset 1–5</li><li>ฝั่งซ้ายบอกชื่อเดิมและลูกศรไปชื่อใหม่ ตัวอักษรแดงเป็นคลาสที่กำหนดตัด</li><li>fungal_infection หลังรวมมี 5,330 ไฟล์ = 2,968 + 2,362 ส่วน hypersensitivity มี 1,998 = 601 + 1,308 + 89</li><li>การรวมชื่อไม่ลดจำนวนไฟล์ การตัด hotspot / flea allergy / mange จึงทำให้ยอดลดลง 235 ไฟล์ ภาพซ้ำจะจัดการต่อภายหลัง</li></ul></section>
 <section class="panel"><p class="mini-heading">ตัดสินใจอะไร</p><h2>ตาราง Mapping พร้อมจำนวนและเหตุผล</h2><div class="table-filter" role="group" aria-label="กรองการกระทำ">${[['all','ทั้งหมด'],['keep','Keep · คงไว้'],['merge','Merge · รวม'],['drop','Drop · ตัด']].map(([id,label])=>`<button data-filter="${id}" aria-pressed="${id==='all'}">${label}</button>`).join('')}</div><div class="table-scroll"><table><thead><tr><th scope="col">ชื่อเดิมหลังปรับสะกด</th><th scope="col">คลาสปลายทาง</th><th scope="col">การกระทำ</th><th scope="col">ไฟล์</th><th scope="col">เหตุผลในโครงการ</th></tr></thead><tbody id="mapping-body"></tbody></table></div><p id="mapping-count" class="table-summary" aria-live="polite"></p></section>
 <div class="two-col"><section class="panel"><h3>หลักฐาน 3 ชั้นที่ต้องแยกกัน</h3><ol class="topic-detail-list"><li><strong>ชื่อ:</strong> สะกดให้ตรงก่อน ยังไม่สรุปว่าโรคเดียวกัน</li><li><strong>ภาพ:</strong> เทียบตัวอย่างแยกแหล่งเพื่อดูความสอดคล้องและข้อสงสัย</li><li><strong>นิยามและขอบเขต:</strong> ใช้ตัดสินกลุ่มเป้าหมาย พร้อมเอกสารรองรับที่ใช้จริง</li></ol></section><section class="panel"><h3>Library ที่ใช้ทำอะไร</h3><p><code>dict</code> เก็บ Mapping<br><code>Pandas.map</code> ติดชื่อและธง<br><code>groupby / pivot_table</code> นับภาพ<br><code>Matplotlib</code> วาดกราฟก่อน–หลัง<br><code>to_csv</code> เก็บตารางส่งต่อ</p></section></div>
 <div class="note warning"><strong>สถานะหลักฐาน:</strong> เหตุผล Mapping แสดงตามโค้ดโครงการ ไม่ใช่ข้อยืนยันทางการแพทย์ ในต้นฉบับที่ตรวจยังไม่มีเอกสารนิยามแนบครบให้ยืนยันเหตุผลทุกกลุ่ม ต้องเติมแหล่งที่ใช้จริงก่อนอ้างว่าได้ตรวจเอกสารแล้ว</div>
 <section class="panel"><p class="mini-heading">เข้าใจวิธีทำ</p><h2>เปิดโค้ดทีละช่วง</h2><p>โค้ดถอดจาก Cell 2.3 ของต้นฉบับ แต่ละส่วนพับไว้เพื่อให้อ่านเหตุผลก่อนรายละเอียด</p>${data.codeParts.map((code,i)=>`<details><summary>${escape(code.split('\n')[0].replace(/^#\s*/,''))}</summary><div class="code-toolbar"><span>Python · ส่วน ${i+1}/${data.codeParts.length}</span><button class="copy" data-copy="${i}">คัดลอกโค้ด</button></div><pre><code>${escape(code)}</code></pre></details>`).join('')}<p class="caption"><a href="assets/mapping-code.py" download>ดาวน์โหลดโค้ด Cell 2.3 ทั้งหมด</a> · อ่านประกอบเท่านั้น เว็บไม่รันโค้ด Python</p></section>
 <details><summary>ข้อมูลเข้า–ออก และไฟล์ที่ส่งต่อ</summary><div class="detail-body"><p><strong>รับเข้า:</strong> ok ที่มี path, md5, w, h, ds, src, cls, cls_norm, orig_split และ OUT/PALETTE/savefig</p><p><strong>สร้างคอลัมน์:</strong> cls_final = ชื่อปลายทาง, map_action = keep/merge/drop, grp = รหัสกลุ่ม, is_dropcls = ธงคลาสที่ตัด</p><p><strong>ส่งออก:</strong> class_mapping.csv, inventory_mapped.csv และกราฟ 24_class_mapping_before_after</p><p><strong>ข้อควรจำ:</strong> before/after ใน Cell นี้เป็นตารางสำหรับวาดกราฟ ไม่ใช่ before ที่โหลดใหม่จาก CSV ในขั้น 3.1</p></div></details>
 <section class="panel quiz"><p class="mini-heading">ถ้าอาจารย์ถาม</p><h2>ลองตอบก่อนเปิดเฉลย</h2>${questions.map(([q,a])=>`<details><summary>${escape(q)}</summary><div class="detail-body">${escape(a)}</div></details>`).join('')}<details><summary>เล่าขั้นนี้ใน 30 วินาที</summary><div class="detail-body">ผมนำชื่อคลาสจากหลายแหล่งมาปรับการสะกดและเปิดดูตัวอย่างก่อน จากนั้นกำหนด CLASS_MAP ว่าจะเก็บ รวม หรือตัดชื่อไหนตามขอบเขตโครงการ ได้กลุ่มเป้าหมาย 6 คลาส พร้อมบันทึกเหตุผลและตาราง Mapping ขั้นนี้ยังไม่ลบภาพซ้ำหรือย้ายภาพจริง แต่ส่งรหัสกลุ่มไปใช้ตรวจซ้ำและ Clean ต่อครับ</div></details></section>${extras(t)}${source()}${pager(t)}`;
 table();
}
function route(){
 searchQuery=$('#search').value;
 const h=location.hash||'#/';
 const dec=(x)=>{try{return decodeURIComponent(x);}catch{return null;}};
 const m2=h.match(/^#\/part-2(?:\/step\/(.+))?\/?$/);
 let id='', known=true;
 if(m2){setPart('2');id=m2[1]?dec(m2[1]):'';}
 else{setPart('1');if(h.startsWith('#/step/'))id=dec(h.slice(7));else known=['#','#/',''].includes(h);}
 current=id?topics.find(t=>t.id===id):undefined;
 if(!known || (id!=='' && !current)){$('#main').innerHTML=`<div class="not-found"><h1>ไม่พบหัวข้อนี้</h1><p>เลือกหัวข้อจากสารบัญ หรือกลับไปเริ่มที่ Timeline ของ ${PX().label}</p><a class="button dark" href="${PX().base}">กลับ Timeline</a></div>`;}
 else if(part==='2' && current)$('#main').innerHTML=title(current)+renderTopicPage(current.id,data.part2.topicContent[current.id],nbOf(current.id),escape,titleOf,ctxOf())+source()+pager(current);
 else if(current?.id==='2.3')mapping(current);
 else if(current && data.chapters?.[current.id])$('#main').innerHTML=title(current)+renderChapter(data.chapters[current.id],current.id,escape)+extras(current)+source()+pager(current);
 else if(current && data.topicContent?.[current.id] && nbOf(current.id))$('#main').innerHTML=title(current)+renderTopicPage(current.id,data.topicContent[current.id],nbOf(current.id),escape,titleOf)+source()+pager(current);
 else if(current)overview(current);else home();
 nav();closeMenu();showActive();window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});
 document.title=current?`${current.title} · ${PX().label} · Doo-Pet Guide`:`Timeline ${PX().label} · Doo-Pet Colab Guide`;
}
function search(){
 searchQuery=$('#search').value.trim();nav();if(current)return;
 if(!searchQuery){home();return;}
 const found=topics.filter(t=>`${t.title} ${t.method} ${t.output}`.toLowerCase().includes(searchQuery.toLowerCase()));
 $('#main').innerHTML=`<p class="eyebrow">ค้นหาคู่มือ · ${PX().label}</p><h1>ผลการค้นหาใน ${PX().label}</h1><p class="lead">พบ ${found.length} หัวข้อใน ${PX().label} สำหรับ “${escape(searchQuery)}”</p><div class="search-result">${found.map(t=>`<a class="timeline-card" href="${link(t)}"><span class="chapter-mark">${part==='2'?'ABCD'[t.group]:t.group+1}</span><div><h3>${escape(t.title)}</h3><p>${escape(t.method)}</p></div></a>`).join('')||'<p class="empty">ลองคำสั้น ๆ เช่น MD5, pHash, คลาส หรือ ZIP</p>'}</div>`;
}
$('#search').addEventListener('input',search);
$('#menu').addEventListener('click',()=>{const open=document.body.classList.toggle('nav-open');$('#menu').setAttribute('aria-expanded',String(open));$('#shade').hidden=!open;if(open)requestAnimationFrame(showActive);});
$('#shade').addEventListener('click',closeMenu);
$('#nav').addEventListener('scroll',()=>requestAnimationFrame(placeTab),{passive:true});
window.addEventListener('resize',()=>requestAnimationFrame(placeTab));
$('#nav').addEventListener('focusin',placeTab);$('#nav').addEventListener('focusout',()=>setTimeout(placeTab));
if('ResizeObserver' in window)new ResizeObserver(()=>placeTab()).observe($('#nav'));
document.fonts?.ready.then(placeTab);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
document.addEventListener('click',async e=>{
 const filter=e.target.closest('[data-filter]');if(filter){document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===filter)));table(filter.dataset.filter);}
 const mark=e.target.closest('[data-read]');if(mark){const id=mark.dataset.read;read.has(id)?read.delete(id):read.add(id);try{localStorage.setItem(PX().readKey,JSON.stringify([...read]));}catch{}mark.textContent=read.has(id)?'✓ อ่านแล้ว':'ทำเครื่องหมายอ่านแล้ว';mark.setAttribute('aria-pressed',String(read.has(id)));nav();}
 const copy=e.target.closest('[data-copy]');if(copy){try{await navigator.clipboard.writeText(data.codeParts[Number(copy.dataset.copy)]);copy.textContent='คัดลอกแล้ว';}catch{copy.textContent='เลือกข้อความเพื่อคัดลอก';}}
 const chapterCopy=e.target.closest('[data-chapter-copy]');if(chapterCopy){try{await navigator.clipboard.writeText(data.chapters[chapterCopy.dataset.chapter].codeParts[Number(chapterCopy.dataset.chapterCopy)]);chapterCopy.textContent='คัดลอกแล้ว';}catch{chapterCopy.textContent='เลือกข้อความเพื่อคัดลอก';}}
 const graph=e.target.closest('[data-graph]');
 if(graph && ['phash.png','clusters.png'].includes(graph.dataset.graph)){const d=$('#graph-dialog');d.classList.remove('fit');$('#zoom-toggle').textContent='พอดีจอ';$('#graph-title').textContent=graph.dataset.graphTitle;d.querySelector('img').src='assets/'+graph.dataset.graph;d.querySelector('img').alt=graph.dataset.graphTitle;d.showModal();}
 if(e.target.closest('#open-graph')){const d=$('#graph-dialog');d.classList.remove('fit');$('#zoom-toggle').textContent='พอดีจอ';$('#graph-title').textContent='กราฟต้นฉบับจาก Colab · ขั้น 2.3';d.querySelector('img').src='assets/class-mapping.png';d.querySelector('img').alt='กราฟก่อนและหลังจัดคลาส';d.showModal();}
 const zoom=e.target.closest('[data-zoom-src]');
 if(zoom){const d=$('#graph-dialog'),img=d.querySelector('img');$('#graph-title').textContent=zoom.dataset.zoomTitle;img.src=zoom.dataset.zoomSrc;img.alt=zoom.dataset.zoomTitle;const fit=innerWidth>=700;d.classList.toggle('fit',fit);$('#zoom-toggle').textContent=fit?'ดูขนาดจริง':'พอดีจอ';d.showModal();}
 if(e.target.closest('#zoom-toggle')){const d=$('#graph-dialog');const fit=d.classList.toggle('fit');$('#zoom-toggle').textContent=fit?'ดูขนาดจริง':'พอดีจอ';}
 if(e.target.id==='graph-dialog')$('#graph-dialog').close();
 const copyText=async(el,text)=>{let ok=false;try{await navigator.clipboard.writeText(text);ok=true;}catch{const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.append(ta);ta.select();try{ok=document.execCommand('copy');}catch{}ta.remove();}el.textContent=ok?'คัดลอกแล้ว':'เลือกข้อความเพื่อคัดลอก';};
 const all=e.target.closest('[data-copy-all]');if(all)await copyText(all,combinedCode(all.dataset.copyAll,nbOf(all.dataset.copyAll),partData().notebook.source.file));
 const cell=e.target.closest('[data-copy-cell]');if(cell){const [id,i]=cell.dataset.copyCell.split('|');await copyText(cell,nbOf(id).cells[Number(i)].code);}
 const part=e.target.closest('[data-copy-part]');if(part){const [id,ci,pi]=part.dataset.copyPart.split('|');await copyText(part,nbOf(id).cells[Number(ci)].parts[Number(pi)]);}
 if(e.target.closest('#close-graph'))$('#graph-dialog').close();
});
window.addEventListener('hashchange',route);
try{const r=await fetch('data.json');if(!r.ok)throw new Error('HTTP '+r.status);data=await r.json();setPart('1');route();}catch{$('#main').innerHTML='<div class="error"><h1>ยังเปิดข้อมูลคู่มือไม่ได้</h1><p>เปิดเว็บผ่าน HTTP เช่น npm run dev แทนการดับเบิลคลิก HTML แล้วลองโหลดใหม่</p><button class="button" id="retry">ลองอีกครั้ง</button></div>';$('#retry').onclick=()=>location.reload();}
