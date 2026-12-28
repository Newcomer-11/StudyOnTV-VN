import assert from 'node:assert/strict';
import {extractDocument,parseQuestionText} from './document-import.ts';
const items=parseQuestionText('1. 2 + 2 = ?\nA. 3\nB. 4\nĐáp án: B\nGiải thích: Cộng lại bằng 4\n2. Chọn số chẵn\nA. 2 B. 3 C. 4\nĐáp án: AC\n3. Trái Đất hình cầu\nĐáp án: Đúng\n4. Quả táo trong tiếng Anh\nĐáp án: apple|Apple');
assert.equal(items.length,4);
assert.deepEqual(items[0].a,['3','4']);assert.equal(items[0].k,1);assert.equal(items[0].tip,'Cộng lại bằng 4');
assert.deepEqual(items[1].correctIndices,[0,2]);assert.equal(items[2].type,'boolean');
assert.deepEqual(items[3].answers,['apple','Apple']);
assert.throws(()=>parseQuestionText('1. Câu hỏi không có đáp án'),/Không nhận diện được/);
assert.throws(()=>parseQuestionText('1. question\nA. first\nB. second\nĐáp án: D'),/Không nhận diện được/);
assert.throws(()=>parseQuestionText(''),/không có chữ để trích xuất/);

const utf8Json=new File(['\uFEFF{"items":[{"q":"1+1","a":["1","2"],"k":1}]}'],'shared-bank',{type:'application/octet-stream'});
assert.equal(await extractDocument(utf8Json),'{"items":[{"q":"1+1","a":["1","2"],"k":1}]}');

const binaryFile=new File([new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0x00,0x00,0x00,0x0d])],'photo.png',{type:'image/png'});
await assert.rejects(()=>extractDocument(binaryFile),/không được hỗ trợ/);

console.log('PASS document parsing: single/multiple/boolean/text, explanations, binary rejection and invalid input');
