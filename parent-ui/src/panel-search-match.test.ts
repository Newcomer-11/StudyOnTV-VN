import assert from 'node:assert/strict';
import { fuzzyTextMatch, scorePanelEntry } from './panel-search-match.ts';

type Entry = { id: string; title: string; keywords: string; where: string };

const entries: Entry[] = [
  { id: 'home-unlock', title: 'Mở khóa tạm thời / Tạm dừng / Khóa ngay', keywords: 'mở khóa thêm giờ cộng phút tạm dừng không giới hạn unlock lock', where: 'Hôm nay' },
  { id: 'rules-main', title: 'Học đổi giờ / Đạt mục tiêu / Chỉ học không khóa', keywords: 'thưởng phút giới hạn ngày tỷ lệ đúng vượt ải quota rules', where: 'Quy tắc' },
  { id: 'rules-rest', title: 'Nghỉ bắt buộc bảo vệ mắt', keywords: 'bảo vệ mắt nghỉ ngơi nghỉ mắt eye care rest', where: 'Quy tắc' },
  { id: 'set-children', title: 'Hồ sơ của bé', keywords: 'bé con hồ sơ đổi bé mã pin child profile', where: 'Cài đặt · Bé' },
  { id: 'set-speech', title: 'Cài đặt giọng đọc', keywords: 'đọc to giọng đọc âm thanh tốc độ đọc tts edge deepseek azure', where: 'Cài đặt · AI' },
  { id: 'set-speech-auto', title: 'Tự động đọc câu hỏi', keywords: 'tự động đọc đọc to câu hỏi giọng đọc speech', where: 'Quy tắc · Cách làm bài' },
  { id: 'set-countdown', title: 'Hiển thị đồng hồ đếm ngược / Vị trí góc', keywords: 'đếm ngược góc màn hình thời gian còn lại countdown corner', where: 'Cài đặt · Giao diện' },
  { id: 'set-font', title: 'Cỡ chữ trang học', keywords: 'cỡ chữ phóng to thu nhỏ font size scale', where: 'Cài đặt · Giao diện' },
  { id: 'set-security', title: 'Mật khẩu quản trị', keywords: 'mật khẩu đổi mật khẩu bảo mật password security', where: 'Cài đặt · Bảo mật' },
  { id: 'set-keepalive', title: 'Chạy nền & Tự kiểm tra quyền', keywords: 'chạy nền tự khởi chạy pin trợ năng hiển thị đè keepalive', where: 'Cài đặt · Thiết bị' },
  { id: 'adv-guard', title: 'Quản lý ứng dụng & Danh sách trắng', keywords: 'danh sách trắng danh sách đen chặn ứng dụng whitelist blacklist', where: 'Quy tắc · Ứng dụng' },
  { id: 'adv-memory', title: 'Ôn tập tự động & Kho câu sai', keywords: 'lặp lại ngắt quãng ôn tập câu sai sổ câu sai spaced repetition', where: 'Quy tắc · Ôn tập' },
  { id: 'set-ai', title: 'Cấu hình dịch vụ AI', keywords: 'ai api key deepseek openai gemini ollama', where: 'Cài đặt · AI' },
];

const rank = (query: string) =>
  entries
    .map((e) => ({ id: e.id, score: scorePanelEntry(query, e.title, e.keywords, e.where) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.id);

// 1. Vietnamese & English synonyms and filler removal
assert.ok(rank('cách đổi mật khẩu').slice(0, 2).includes('set-security'), 'should match password settings');
assert.ok(rank('chữ nhỏ quá').includes('set-font'), 'should match font scale');
assert.equal(rank('cỡ chữ')[0], 'set-font', 'should rank font scale first');
assert.equal(rank('bảo vệ mắt')[0], 'rules-rest', 'should rank eye care rest first');
assert.ok(rank('chuyển hồ sơ bé').includes('set-children'), 'should match child profiles');
assert.ok(rank('chặn ứng dụng').includes('adv-guard'), 'should match app guard');
assert.ok(rank('chạy nền tự khởi chạy').includes('set-keepalive'), 'should match keepalive');
assert.ok(rank('mở khóa tạm thời').includes('home-unlock'), 'should match quick unlock');
assert.ok(rank('thưởng phút').includes('rules-main'), 'should match rules');
assert.ok(rank('đọc to').includes('set-speech'), 'should match speech settings');
assert.ok(rank('sổ câu sai').includes('adv-memory'), 'should match wrong book / review');

// 2. Diacritic-insensitive matching
assert.equal(rank('co chu')[0], 'set-font', 'diacritic-free co chu should match cỡ chữ');
assert.equal(rank('mat khau')[0], 'set-security', 'diacritic-free mat khau should match mật khẩu');

// 3. English typo tolerance
assert.equal(rank('coundown')[0], 'set-countdown', 'coundown typo should match countdown');
assert.ok(rank('whitleist').includes('adv-guard'), 'whitleist typo should match whitelist');
assert.ok(rank('deepsek').includes('set-ai'), 'deepsek typo should match deepseek');

// 4. Noise rejection
assert.deepEqual(rank('zzzzqqqq'), []);

// 5. App filter fuzzy matching
assert.ok(fuzzyTextMatch('toan', 'Toán học lớp 3') > 0);
assert.ok(fuzzyTextMatch('yout', 'com.google.android.youtube.tv') > 0);
assert.equal(fuzzyTextMatch('zzzz', 'YouTube Kids'), 0);

console.log('PASS panel-search fuzzy match (VI + EN): synonyms, fillers, diacritics, subsequence, typos, noise rejection');
