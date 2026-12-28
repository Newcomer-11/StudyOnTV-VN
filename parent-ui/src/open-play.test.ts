import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const bank:any=JSON.parse(readFileSync(new URL('../../data/banks/open-play.json',import.meta.url),'utf8'));
const types=['single','multiple','boolean','text','subjective'];
const languages=['','vi-VN','en-US','en-GB'];

assert.equal(bank.version,2);
assert.ok(Array.isArray(bank.items)&&bank.items.length>=1&&bank.items.length<=5000);
const covered=new Set<string>(),stems=new Set<string>(),subjects=new Set<string>();
for(const item of bank.items){
 const type=item.type||'single';
 const where=`Question "${String(item.q).slice(0,20)}"`;
 assert.ok(types.includes(type),`${where} unsupported type: ${type}`);
 assert.equal(typeof item.q,'string');
 assert.ok(item.q.trim().length>0&&item.q.length<=5000,`${where} stem empty or too long`);
 assert.ok(!/<[a-z\/]/i.test(item.q),`${where} stem must not contain HTML`);
 covered.add(type);
 if(type==='text'){
  assert.ok(Array.isArray(item.answers)&&item.answers.length>0,`${where} fill-in missing answers`);
  assert.ok(item.answers.every((a:any)=>typeof a==='string'&&a.trim()),`${where} fill-in answers cannot be empty`);
 }else if(type==='subjective'){
  assert.ok(String(item.modelAnswer||'').trim(),`${where} subjective missing modelAnswer`);
  assert.ok(String(item.rubric||'').trim(),`${where} subjective missing rubric`);
 }else{
  const options=type==='boolean'?['Đúng','Sai']:item.a;
  assert.ok(Array.isArray(options)&&options.length>=2&&options.length<=8,`${where} requires 2-8 options`);
  assert.ok(options.every((o:any)=>typeof o==='string'&&o.trim()),`${where} options cannot be empty`);
  const indices=type==='multiple'?item.correctIndices:[item.k];
  assert.ok(Array.isArray(indices)&&indices.length>0,`${where} missing correct answer`);
  for(const index of indices)assert.ok(Number.isInteger(index)&&index>=0&&index<options.length,`${where} answer index out of range`);
 }
 const difficulty=item.difficulty??2;
 assert.ok(Number.isInteger(difficulty)&&difficulty>=1&&difficulty<=5,`${where} difficulty must be 1-5`);
 if(item.bank!==undefined)assert.ok(item.bank.trim().length>=1&&item.bank.trim().length<=64,`${where} invalid bank name length`);
 if(item.language!==undefined)assert.ok(languages.includes(item.language),`${where} unsupported speech language`);
 for(const key of ['image','audio'])if(item[key])assert.match(item[key],/^https?:\/\//,`${where} ${key} must be http(s) URL`);
 assert.equal(item.id,undefined,`${where} sample bank must not hardcode id`);
 assert.ok(!stems.has(item.q),`${where} duplicate stem`);
 stems.add(item.q);
 if(item.subject)subjects.add(item.subject);
}
for(const type of types)assert.ok(covered.has(type),`Sample bank missing type: ${type}`);
assert.ok(subjects.size>=5,`Sample bank too few subjects: ${[...subjects].join(', ')}`);
console.log(`PASS open-play.json (${bank.items.length} questions, ${types.length} types, ${subjects.size} subjects)`);
