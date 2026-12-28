import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeBank,parseBankJson} from './question-import.ts';

// 1. Built-in sample bank round-trips intact
const bank:any=JSON.parse(readFileSync(new URL('../../data/banks/open-play.json',import.meta.url),'utf8'));
const own=normalizeBank(bank);
assert.equal(own.total,bank.items.length);
assert.deepEqual(own.issues,[]);
for(let i=0;i<bank.items.length;i++){
 const before=bank.items[i],after=own.items[i];
 assert.equal(after.q,before.q);
 assert.equal(after.type,before.type);
 assert.equal(after.difficulty,before.difficulty??2);
 assert.deepEqual(after.a,before.a??(before.type==='boolean'?['Đúng','Sai']:undefined));
 assert.equal(after.k,before.k);
 assert.deepEqual(after.correctIndices,before.correctIndices);
 assert.deepEqual(after.answers,before.answers);
 assert.equal(after.modelAnswer,before.modelAnswer);
 assert.equal(after.subject,before.subject);
 assert.equal(after.bank,before.bank);
 assert.equal(after.tip,before.tip);
 assert.equal(after.language,before.language??undefined);
}

// 2. Vietnamese field aliases
assert.deepEqual(normalizeBank([{'câu hỏi':'Thủ đô của Việt Nam là gì?','lựa chọn':['Hà Nội','Đà Nẵng','Huế'],'đáp án':'A',type:'single','giải thích':'Thủ đô là Hà Nội',difficulty:1}]).items[0],
 {q:'Thủ đô của Việt Nam là gì?',type:'single',difficulty:1,a:['Hà Nội','Đà Nẵng','Huế'],k:0,tip:'Thủ đô là Hà Nội'});

// 3. English field names + object options
assert.equal(normalizeBank([{question:'2 + 2 = ?',options:[{text:'3'},{text:'4'}],answer:'B'}]).items[0].k,1);

// 4. 1-based numbering detection
const oneBased=normalizeBank([{question:'a',options:['x','y','z'],answer:3},{question:'b',options:['x','y'],answer:1}]).items;
assert.deepEqual(oneBased.map(q=>q.k),[2,0]);

// 5. 0-based numbering detection
const zeroBased=normalizeBank([{question:'a',options:['x','y'],answer:0},{question:'b',options:['x','y'],answer:1}]).items;
assert.deepEqual(zeroBased.map(q=>q.k),[0,1]);

// 6. Multiple choice letters
for(const answer of ['A;C','AC','A,C','a c'])assert.deepEqual(normalizeBank([{question:'Pick even numbers',options:['1','2','3','4'],answer}]).items[0].correctIndices,[0,2],`answer: ${answer}`);

// 7. Boolean questions
assert.equal(normalizeBank([{'câu hỏi':'Trái Đất hình cầu','đáp án':'Đúng'}]).items[0].k,0);
assert.equal(normalizeBank([{'câu hỏi':'Trái Đất hình vuông','đáp án':'×'}]).items[0].k,1);
assert.equal(normalizeBank([{'câu hỏi':'Mặt Trời mọc ở hướng Đông','đáp án':true}]).items[0].type,'boolean');

// 8. Fill-in-the-blank multiple accepted answers
assert.deepEqual(normalizeBank([{'câu hỏi':'Quả táo tiếng Anh là gì','đáp án':'apple|Apple'}]).items[0].answers,['apple','Apple']);

// 9. Option prefix stripping & HTML stripping
const messy=normalizeBank([{question:'<p>1 + 1 = ?</p>',options:['A. 1','B. 2'],answer:'B'}]).items[0];
assert.equal(messy.q,'1 + 1 = ?');
assert.deepEqual(messy.a,['1','2']);

// 10. Invalid items are skipped with index reporting
const mixed=normalizeBank([
 {question:'Valid item',options:['Đúng','Sai'],answer:'A'},
 {name:'Missing stem'},
 {question:'Missing options and answer'},
 {'câu hỏi':'Valid fill','đáp án':'answer'}
]);
assert.equal(mixed.items.length,2);
assert.deepEqual(mixed.issues.map(i=>i.index),[2,3]);
assert.match(mixed.issues[0].reason,/nội dung câu hỏi/i);
assert.match(mixed.issues[1].reason,/lựa chọn và đáp án/i);

// 11. Common wrappers
assert.equal(normalizeBank({version:2,items:[{question:'a',options:['x','y'],answer:'A'}]}).items.length,1);
assert.equal(normalizeBank({data:{questions:[{question:'a',options:['x','y'],answer:'A'}]}}).items.length,1);
const banks=normalizeBank({banks:[{name:'Toán lớp 3',questions:[{question:'a',options:['x','y'],answer:'A'},{question:'b',options:['x','y'],answer:'B'}]}]});
assert.deepEqual(banks.items.map(q=>q.bank),['Toán lớp 3','Toán lớp 3']);

// 12. Single object import
assert.equal(normalizeBank({question:'a',options:['x','y'],answer:'A'}).items.length,1);

// 13. JSON / JSONL parsing & error handling
assert.equal(parseBankJson('[{"q":"a"}]').length,1);
assert.equal(parseBankJson('{"q":"a"}\n{"q":"b"}').length,2);
assert.throws(()=>parseBankJson('{oops'),/JSON/);

// 14. Unsupported type reported explicitly
assert.match(normalizeBank([{question:'a',options:['x','y'],answer:'A',type:'ordering'}]).issues[0].reason,/ordering/);

// 15. optionA/optionB fields + answer text
const lettered=normalizeBank([{question:'Capital of Vietnam',optionA:'Hà Nội',optionB:'Đà Nẵng',optionC:'Huế',answer:'A. Hà Nội'}]).items[0];
assert.deepEqual(lettered.a,['Hà Nội','Đà Nẵng','Huế']);
assert.equal(lettered.k,0);

// 16. Language field: VI & EN only; unsupported tags reset to empty (follow system)
assert.equal(normalizeBank([{question:'a',options:['x','y'],answer:'A',language:'vi_VN'}]).items[0].language,'vi-VN');
assert.equal(normalizeBank([{question:'a',options:['x','y'],answer:'A',language:'en_GB'}]).items[0].language,'en-GB');
assert.equal(normalizeBank([{question:'a',options:['x','y'],answer:'A',language:'klingon'}]).items[0].language,'');

// 17. Round-trip preservation of multiline text, max 4 images, option images, enabled:false
const roundTripInput={
 version:2,
 items:[
  {
   id:'q-rich-1',
   type:'single',
   q:'Đọc điều kiện sau:\r\n- **An** lớn hơn **Bình** 2 tuổi\r\n- ==Tổng số tuổi== là $18$',
   a:['','',''],
   optionImages:['data:image/webp;base64,AAA','data:image/webp;base64,BBB','/api/media/opt-c.webp'],
   k:1,
   difficulty:3,
   tip:'Các bước giải:\n- Gọi tuổi Bình là $x$\n- Ta có $2x+2=18$',
   images:['/api/media/1.webp','https://example.com/2.png','data:image/jpeg;base64,333','https://example.com/4.png','https://example.com/5-ignored.png'],
   enabled:false
  },
  {
   id:'q-subj-1',
   type:'subjective',
   q:'Chứng minh định lý Pythagoras:\n- Vẽ tam giác vuông\n- Trình bày các bước',
   modelAnswer:'Bước 1: Dựng hình vuông\r\nBước 2: Suy ra $a^2+b^2=c^2$',
   rubric:'Vẽ hình đúng 40 điểm\nLập luận chặt chẽ 60 điểm',
   difficulty:4,
   enabled:true
  }
 ]
};
const roundTrip=normalizeBank(parseBankJson(JSON.stringify(roundTripInput)));
assert.deepEqual(roundTrip.issues,[]);
assert.equal(roundTrip.items.length,2);
const rt0=roundTrip.items[0];
assert.equal(rt0.q,'Đọc điều kiện sau:\n- **An** lớn hơn **Bình** 2 tuổi\n- ==Tổng số tuổi== là $18$');
assert.deepEqual(rt0.a,['','','']);
assert.deepEqual(rt0.optionImages,['data:image/webp;base64,AAA','data:image/webp;base64,BBB','/api/media/opt-c.webp']);
assert.equal(rt0.k,1);
assert.equal(rt0.tip,'Các bước giải:\n- Gọi tuổi Bình là $x$\n- Ta có $2x+2=18$');
assert.equal(rt0.images.length,4);
assert.equal(rt0.image,'/api/media/1.webp');
assert.equal(rt0.enabled,false);

const rt1=roundTrip.items[1];
assert.equal(rt1.q,'Chứng minh định lý Pythagoras:\n- Vẽ tam giác vuông\n- Trình bày các bước');
assert.equal(rt1.modelAnswer,'Bước 1: Dựng hình vuông\nBước 2: Suy ra $a^2+b^2=c^2$');
assert.equal(rt1.rubric,'Vẽ hình đúng 40 điểm\nLập luận chặt chẽ 60 điểm');
assert.equal(rt1.enabled,undefined);

// 18. Listening text takes precedence over audio URL
const listenItem=normalizeBank([{question:'Listen and choose the right reply.',options:['It is next to the bank.','By bus.'],answer:'A',
 listenText:'Where is the bookstore?',audioUrl:'https://example.com/a.mp3',listenTimes:3,listenRequired:true}]).items[0];
assert.equal(listenItem.listen,'Where is the bookstore?');
assert.equal(listenItem.audio,undefined);
assert.equal(listenItem.listenTimes,3);
assert.equal(listenItem.listenRequired,true);
assert.equal(normalizeBank([{question:'Listen',options:['x','y'],answer:'B',listen:'sheep',listenRate:1.1}]).items[0].listenRate,1.1);
assert.equal(normalizeBank([{question:'Listen',options:['x','y'],answer:'B',listen:'sheep',listenRate:3}]).items[0].listenRate,undefined);

// 19. Listen-only questions default stem automatically; blank listen still fails
const listenOnly=normalizeBank([
 {listen:'How are you?',options:['Fine, thank you.','It is Monday.'],answer:'A'},
 {q:'',listenText:'apple',a:['Quả táo','Quả chuối'],k:0},
 {listen:'   ',options:['x','y'],answer:'A'}
]);
assert.equal(listenOnly.items.length,2);
assert.equal(listenOnly.items[0].q,'Nghe âm thanh và trả lời');
assert.equal(listenOnly.items[0].listen,'How are you?');
assert.equal(listenOnly.items[1].q,'Nghe âm thanh và trả lời');
assert.equal(listenOnly.items[1].listen,'apple');
assert.equal(listenOnly.issues.length,1);
assert.equal(listenOnly.issues[0].index,3);
assert.match(listenOnly.issues[0].reason,/nội dung câu hỏi/i);

console.log('question-import tests passed');
