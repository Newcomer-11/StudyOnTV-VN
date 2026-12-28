import assert from 'node:assert/strict';
import {
  buildWrongAiPrompt,
  buildWrongExportFilename,
  buildWrongMarkdown,
  cleanWrongText,
} from './wrong-export.ts';

assert.equal(
  cleanWrongText('<p>Tính $15 \\times 4$:<br/><img src="/api/media/abc.png" /> &nbsp;A &lt; B &amp; C</p>'),
  'Tính $15 \\times 4$:\n[Có hình minh họa]  A < B & C',
);

const sampleItems = [
  {
    id: 'q1',
    q: '<p>Phép tính nào dưới đây cho kết quả <b>48</b>?</p>',
    type: 'single',
    subject: 'Toán',
    level: 'Lớp 3',
    bank: 'Bộ đề mặc định',
    options: ['12 × 3', '16 × 3', '14 × 4', '15 × 3'],
    answer: 'B. 16 × 3',
    explain: 'Tính $10 \\times 3 = 30$, sau đó $6 \\times 3 = 18$, cộng lại bằng 48.',
    answered: 4,
    correct: 1,
    wrongCount: 3,
    lastAt: 1700000000000,
    lastCorrect: false,
    lastWrongAnswer: 'A. 12 × 3',
  },
  {
    id: 'q2',
    q: 'Viết nghĩa tiếng Việt của từ apple',
    type: 'text',
    subject: 'Tiếng Anh',
    level: 'Lớp 3',
    bank: 'Từ vựng',
    options: [],
    answer: 'Quả táo',
    explain: '',
    answered: 3,
    correct: 2,
    wrongCount: 1,
    lastAt: 1700000000000,
    lastCorrect: true,
  },
];

const prompt = buildWrongAiPrompt({
  items: sampleItems,
  scope: 'ever',
  childName: 'Minh',
  subject: '__all__',
  bySubject: [{ subject: 'Toán', accuracy: 76, wrong: 3, answered: 40 }],
  now: new Date(2026, 11, 21, 21, 30),
});

assert.ok(prompt.includes('Minh'));
assert.ok(prompt.includes('Tất cả câu từng sai'));
assert.ok(prompt.includes('Tổng 2 câu sai'));
assert.ok(prompt.includes('Toán tỷ lệ đúng 76%'));
assert.ok(prompt.includes('### 1. [Toán · Lớp 3 · Trắc nghiệm 1 đáp án] Sai 3 lần / Tổng 4 lượt · Chưa thành thạo'));
assert.ok(prompt.includes('- B. 16 × 3'));
assert.ok(prompt.includes('**Đáp án sai gần nhất của bé**: A. 12 × 3'));
assert.ok(prompt.includes('**Đáp án đúng**: B. 16 × 3'));
assert.ok(prompt.includes('### 2. [Tiếng Anh · Lớp 3 · Điền khuyết] Sai 1 lần / Tổng 3 lượt · Gần nhất đã đúng'));
assert.ok(!prompt.includes('<b>'));

const md = buildWrongMarkdown({
  items: sampleItems,
  scope: 'current',
  subject: '__uncategorized__',
  now: new Date(2026, 11, 21, 21, 30),
});
assert.ok(md.includes('# Danh sách phân tích câu sai · Chưa phân loại'));
assert.ok(md.includes('Bộ lọc: Môn=Chưa phân loại'));

assert.equal(
  buildWrongExportFilename({
    childName: 'Minh/1',
    subject: 'Toán',
    now: new Date(2026, 11, 21, 21, 30),
  }),
  'wrong-questions-Minh-1-Toán-20261221.md',
);

console.log('wrong-export tests passed');
