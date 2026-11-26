const $ = (q) => document.querySelector(q);
const escape = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link = (t) => `#/step/${encodeURIComponent(t.id)}`;
let data, topics = [], current, searchQuery = '';
let read = new Set();
try { const saved=JSON.parse(localStorage.getItem('doopet-read-v1')||'[]'); if(Array.isArray(saved)) read=new Set(saved.filter(x=>typeof x==='string')); } catch {}
const num = n => n.toLocaleString('en-US');
const badge = (t) => `<span class="badge ${t.full?'':'outline'}">${t.full?'บทละเอียดพร้อมกราฟจริง':'สรุปขั้นตอน'}</span>`;
function nav() {
  $('#nav').innerHTML = `<a class="nav-home ${!current?'active':''}" href="#/">ภาพรวม Timeline</a>` + data.groups.map(g=>{
    const ts=g.topics.filter(t=>`${t.title} ${t.method} ${t.output}`.toLowerCase().includes(searchQuery.toLowerCase()));
    return ts.length ? `<p class="nav-group">${escape(g.title)}</p>`+ts.map(t=>`<a class="nav-topic ${current?.id===t.id?'active':''}" href="${link(t)}" ${current?.id===t.id?'aria-current="page"':''}>${escape(t.title)}${t.full?'<small>กราฟจริง · Mapping · โค้ด · ซ้อมตอบ</small>':''}${read.has(t.id)?'<small>อ่านแล้ว</small>':''}</a>`).join('') : '';
  }).join('');
  if (searchQuery && !topics.some(t=>`${t.title} ${t.method} ${t.output}`.toLowerCase().includes(searchQuery.toLowerCase()))) $('#nav').insertAdjacentHTML('beforeend','<p class="empty">ไม่พบหัวข้อ ลองคำว่า MD5 หรือคลาส</p>');
}
function closeMenu(){document.body.classList.remove('nav-open');$('#menu').setAttribute('aria-expanded','false');$('#shade').hidden=true;}
function source(){return `<div class="source-box">ต้นฉบับ: ${escape(data.source)}<br>ตรวจเนื้อหา ${data.updated} · ผลตัวเลขและกราฟเป็น Saved Output ไม่ได้รัน Dataset ใหม่<br><a href="docs/content-outline.md" download>ดาวน์โหลดโครงเนื้อหา Markdown</a> · <a href="docs/website-spec.md" download>โครงสร้างเว็บ</a></div>`;}
function home(){
  const all=topics.length, done=topics.filter(t=>read.has(t.id)).length;
  $('#main').innerHTML=`<section class="hero"><p class="eyebrow">DOO-PET / DATA PREPARATION</p><h1>เข้าใจทุกขั้นตอน<br>จากข้อมูลดิบสู่ Dataset พร้อมใช้</h1><p class="lead">คู่มือ Colab ที่เรียงงานให้เป็นเรื่องเดียวกัน เลือกอ่านทีละขั้น ดูเหตุผล ผลลัพธ์ และเปิดโค้ดเฉพาะส่วนที่อยากเข้าใจ</p><div class="hero-bottom"><a class="button primary" href="#/step/2.3">เปิดบทตัวอย่าง 2.3</a><a class="button secondary" href="#/step/${encodeURIComponent(topics[0].id)}">เริ่มอ่านตาม Timeline</a></div></section>
  <div class="facts"><div class="fact"><strong>${data.groups.length}</strong><span>หมวดการทำงาน</span></div><div class="fact"><strong>${all}</strong><span>หัวข้อในคู่มือ</span></div><div class="fact"><strong>${done}/${all}</strong><span>หัวข้อที่อ่านแล้ว</span></div></div>
  <div class="note">เริ่มอ่านได้ทั้งเล่มในระดับสรุป · <strong>หน้า 2.3</strong> เป็นบทต้นแบบที่มีตาราง กราฟต้นฉบับ โค้ดแยกช่วง และคำถามซ้อมตอบ รายละเอียดพร้อมกราฟของหัวข้ออื่นจะเติมในรอบต่อไป</div>
  <div class="section-title"><h2>Timeline ของงานที่ทำ</h2><span>เลือกหมวด หรือเปิดหัวข้อย่อยได้ทันที</span></div><div class="timeline">${data.groups.map((g,i)=>`<section class="timeline-card"><span class="chapter-mark">${i+1}</span><div><h3>${escape(g.title)}</h3><p>${['รับข้อมูล เก็บที่มา และเตรียมเครื่องมือก่อนสำรวจ','สำรวจคุณภาพ ขนาด คลาส และภาพซ้ำก่อนตัดสินใจ','จัดชื่อและขอบเขตคลาสให้ใช้ร่วมกันได้','แยกไฟล์เหมือน ภาพคล้าย และกลุ่มที่ข้ามคลาส','ลงมือย้ายภาพ พร้อมตรวจและบันทึกเหตุผล','สำรวจชุดที่เหลือและเทียบก่อน–หลัง','ส่งต่อภาพพร้อม Manifest และตรวจความครบ'][i]}</p><div class="topic-links">${g.topics.map(t=>`<a class="${t.full?'featured':''}" href="${link(t)}">${escape(t.title)}</a>`).join('')}</div></div></section>`).join('')}</div>${source()}`;
}
function pager(t){const i=topics.indexOf(t);return `<nav class="pager" aria-label="อ่านหัวข้อถัดไป">${i>0?`<a href="${link(topics[i-1])}"><small>หัวข้อก่อนหน้า</small>${escape(topics[i-1].title)}</a>`:'<span></span>'}${i<topics.length-1?`<a href="${link(topics[i+1])}"><small>หัวข้อถัดไป</small>${escape(topics[i+1].title)}</a>`:'<a href="#/">กลับ Timeline</a>'}</nav>`;}
function title(t){return `<div class="breadcrumb"><a href="#/">Timeline</a> / ${escape(data.groups[t.group].title)}</div><div class="page-meta">${badge(t)}<span>ระดับเนื้อหา: ${escape(t.level)}</span><button class="read-mark" data-read="${escape(t.id)}" aria-pressed="${read.has(t.id)}">${read.has(t.id)?'✓ อ่านแล้ว':'ทำเครื่องหมายอ่านแล้ว'}</button></div><h1>${escape(t.title)}</h1>`;}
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
 <section class="panel quiz"><p class="mini-heading">ถ้าอาจารย์ถาม</p><h2>ลองตอบก่อนเปิดเฉลย</h2>${questions.map(([q,a])=>`<details><summary>${escape(q)}</summary><div class="detail-body">${escape(a)}</div></details>`).join('')}<details><summary>เล่าขั้นนี้ใน 30 วินาที</summary><div class="detail-body">ผมนำชื่อคลาสจากหลายแหล่งมาปรับการสะกดและเปิดดูตัวอย่างก่อน จากนั้นกำหนด CLASS_MAP ว่าจะเก็บ รวม หรือตัดชื่อไหนตามขอบเขตโครงการ ได้กลุ่มเป้าหมาย 6 คลาส พร้อมบันทึกเหตุผลและตาราง Mapping ขั้นนี้ยังไม่ลบภาพซ้ำหรือย้ายภาพจริง แต่ส่งรหัสกลุ่มไปใช้ตรวจซ้ำและ Clean ต่อครับ</div></details></section>${source()}${pager(t)}`;
 table();
}
function route(){
 searchQuery=$('#search').value;
 let id='';try{id=decodeURIComponent(location.hash.replace(/^#\/step\//,''));}catch{}
 current=topics.find(t=>t.id===id);
 if(location.hash && !['#','#/'].includes(location.hash) && !current){$('#main').innerHTML='<div class="not-found"><h1>ไม่พบหัวข้อนี้</h1><p>เลือกหัวข้อจากสารบัญ หรือกลับไปเริ่มที่ Timeline</p><a class="button dark" href="#/">กลับ Timeline</a></div>';}
 else if(current?.full)mapping(current);else if(current)overview(current);else home();
 nav();closeMenu();window.scrollTo({top:0,behavior:'instant'});$('#main').focus({preventScroll:true});
 document.title=current?`${current.title} · Doo-Pet Guide`:'Timeline · Doo-Pet Colab Guide';
}
function search(){
 searchQuery=$('#search').value.trim();nav();if(current)return;
 if(!searchQuery){home();return;}
 const found=topics.filter(t=>`${t.title} ${t.method} ${t.output}`.toLowerCase().includes(searchQuery.toLowerCase()));
 $('#main').innerHTML=`<p class="eyebrow">ค้นหาคู่มือ</p><h1>ผลการค้นหา</h1><p class="lead">พบ ${found.length} หัวข้อสำหรับ “${escape(searchQuery)}”</p><div class="search-result">${found.map(t=>`<a class="timeline-card" href="${link(t)}"><span class="chapter-mark">${t.group+1}</span><div><h3>${escape(t.title)}</h3><p>${escape(t.method)}</p></div></a>`).join('')||'<p class="empty">ลองคำสั้น ๆ เช่น MD5, pHash, คลาส หรือ ZIP</p>'}</div>`;
}
$('#search').addEventListener('input',search);
$('#menu').addEventListener('click',()=>{const open=document.body.classList.toggle('nav-open');$('#menu').setAttribute('aria-expanded',String(open));$('#shade').hidden=!open;});
$('#shade').addEventListener('click',closeMenu);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu();});
document.addEventListener('click',async e=>{
 const filter=e.target.closest('[data-filter]');if(filter){document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===filter)));table(filter.dataset.filter);}
 const mark=e.target.closest('[data-read]');if(mark){const id=mark.dataset.read;read.has(id)?read.delete(id):read.add(id);try{localStorage.setItem('doopet-read-v1',JSON.stringify([...read]));}catch{}mark.textContent=read.has(id)?'✓ อ่านแล้ว':'ทำเครื่องหมายอ่านแล้ว';mark.setAttribute('aria-pressed',String(read.has(id)));nav();}
 const copy=e.target.closest('[data-copy]');if(copy){try{await navigator.clipboard.writeText(data.codeParts[Number(copy.dataset.copy)]);copy.textContent='คัดลอกแล้ว';}catch{copy.textContent='เลือกข้อความเพื่อคัดลอก';}}
 if(e.target.closest('#open-graph'))$('#graph-dialog').showModal();
 if(e.target.closest('#close-graph'))$('#graph-dialog').close();
});
window.addEventListener('hashchange',route);
try{const r=await fetch('data.json');if(!r.ok)throw new Error('HTTP '+r.status);data=await r.json();topics=data.groups.flatMap(g=>g.topics);route();}catch{$('#main').innerHTML='<div class="error"><h1>ยังเปิดข้อมูลคู่มือไม่ได้</h1><p>เปิดเว็บผ่าน HTTP เช่น npm run dev แทนการดับเบิลคลิก HTML แล้วลองโหลดใหม่</p><button class="button" id="retry">ลองอีกครั้ง</button></div>';$('#retry').onclick=()=>location.reload();}
