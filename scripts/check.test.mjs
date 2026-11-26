import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const data=JSON.parse(await readFile(new URL('dist/data.json',root),'utf8'));
test('สารบัญทุกหน้ามี ID ไม่ซ้ำและมีหน้าหลักครบ',()=>{
 const ts=data.groups.flatMap(g=>g.topics);
 assert.equal(data.groups.length,7);
 assert.equal(new Set(ts.map(t=>t.id)).size,ts.length);
 for(const id of ['1.1','2.3','2.5','2.6','2.7','2.9-a','2.9-b','2.9-c','2.9-d','2.10','3.5','4.2'])assert.ok(ts.some(t=>t.id===id),id);
 assert.ok(ts.every(t=>t.method&&t.output&&t.title));
 assert.equal(ts.filter(t=>t.full).length,1);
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
