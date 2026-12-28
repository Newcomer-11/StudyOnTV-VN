/** Lightweight fuzzy search for Parent Console (Vietnamese & English). */

const SPACE_PUNCT_RE = /[\s·・•\-_/,:;?!()[\]'"“”‘’]+/g;
const FILLER_RE = /\b(?:làm ơn|cho tôi|muốn|cách|ở đâu|chỉnh|thiết lập|how to|where is|set|change|please)\b/gi;

const SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ['cỡ chữ', 'phóng to', 'thu nhỏ', 'chữ nhỏ', 'chữ to', 'font', 'size', 'scale'],
  ['đọc to', 'giọng đọc', 'âm thanh', 'chính tả', 'nghe', 'tốc độ đọc', 'speech', 'tts', 'voice', 'dictation'],
  ['hiệu ứng âm thanh', 'tắt tiếng', 'âm báo', 'sound', 'sfx', 'mute'],
  ['khóa màn hình', 'mở khóa', 'thêm giờ', 'cộng phút', 'tạm dừng', 'không giới hạn', 'unlock', 'lock', 'pause'],
  ['bảo vệ mắt', 'nghỉ ngơi', 'nghỉ mắt', 'nghỉ bắt buộc', 'rest', 'break', 'eye care'],
  ['danh sách trắng', 'danh sách đen', 'chặn ứng dụng', 'miễn tính giờ', 'giới hạn ứng dụng', 'whitelist', 'blacklist', 'app guard'],
  ['bé', 'con', 'hồ sơ', 'đổi bé', 'chuyển hồ sơ', 'mã pin', 'pin', 'child', 'children', 'kid', 'profile'],
  ['câu sai', 'sổ câu sai', 'kho câu sai', 'ôn tập', 'luyện lại', 'lặp lại ngắt quãng', 'wrong', 'mistake', 'review', 'spaced'],
  ['nhập đề', 'thêm câu hỏi', 'ngân hàng đề', 'xóa đề', 'tải đề', 'word', 'pdf', 'excel', 'json', 'import', 'bank'],
  ['ai', 'deepseek', 'gpt', 'openai', 'gemini', 'ollama', 'api', 'key', 'chấm bài', 'tạo đề', 'viết tay', 'grading'],
  ['chạy nền', 'tự khởi chạy', 'quyền', 'trợ năng', 'hiển thị đè', 'chống gỡ', 'pin', 'adb', 'keepalive', 'background'],
  ['cập nhật', 'nâng cấp', 'sao lưu', 'khôi phục', 'đồng bộ', 'xuất', 'update', 'backup', 'restore', 'sync'],
  ['thưởng phút', 'giới hạn ngày', 'tỷ lệ đúng', 'vượt ải', 'số câu', 'chỉ học', 'quota', 'reward', 'rules'],
  ['khung giờ', 'cuối tuần', 'ngày lễ', 'học trực tuyến', 'lịch', 'schedule', 'weekend', 'holiday'],
  ['đếm ngược', 'góc màn hình', 'thời gian còn lại', 'countdown', 'corner', 'badge'],
  ['báo cáo ngày', 'thông báo', 'webhook', 'mcp', 'tích hợp', 'report', 'integration'],
  ['mật khẩu', 'đổi mật khẩu', 'bảo mật', 'cài đặt hệ thống', 'password', 'security'],
  ['giao diện', 'chế độ tối', 'chế độ sáng', 'khen ngợi', 'ngôn ngữ', 'tiếng việt', 'tiếng anh', 'theme', 'dark', 'light', 'language'],
  ['thống kê', 'lịch sử', 'học lực', 'tiến độ', 'records', 'analytics', 'progress'],
  ['thẻ ghi nhớ', 'học trước', 'video', 'flashcard', 'memorize'],
  ['nhật ký', 'lỗi', 'chẩn đoán', 'logs', 'diagnostics', 'crash'],
];

function stripDiacritics(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
}

function compact(text: string): string {
  return stripDiacritics(text.toLowerCase()).replace(SPACE_PUNCT_RE, '');
}

function stripQueryFillers(query: string): string {
  const cleaned = query.toLowerCase().replace(FILLER_RE, ' ').trim();
  return compact(cleaned).length >= 2 ? cleaned : query.toLowerCase();
}

function subsequenceScore(needle: string, haystack: string): number {
  if (needle.length < 2 || needle.length > haystack.length) return 0;
  let ni = 0;
  let first = -1;
  let last = -1;
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
    if (haystack[hi] === needle[ni]) {
      if (first < 0) first = hi;
      last = hi;
      ni++;
    }
  }
  if (ni !== needle.length) return 0;
  const span = last - first + 1;
  if (span > Math.max(needle.length * 4, needle.length + 10)) return 0;
  const ratio = needle.length / span;
  return Math.round(24 + ratio * 18);
}

function editDistanceWithin(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr.push(val);
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > limit) return limit + 1;
    prev = curr;
  }
  return prev[b.length];
}

function expandSynonyms(query: string): string[] {
  const cQuery = compact(query);
  if (!cQuery) return [];
  const expanded = new Set<string>();
  for (const group of SYNONYM_GROUPS) {
    const matched = group.some((term) => {
      const ct = compact(term);
      if (ct.length < 2) return false;
      return cQuery.includes(ct) || (cQuery.length >= 2 && ct.includes(cQuery));
    });
    if (matched) {
      for (const term of group) expanded.add(compact(term));
    }
  }
  return Array.from(expanded);
}

function latinTypoScore(queryWords: string[], haystack: string): number {
  const hayWords = stripDiacritics(haystack.toLowerCase()).split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  if (!hayWords.length) return 0;
  let best = 0;
  for (const rawWord of queryWords) {
    const qw = stripDiacritics(rawWord);
    if (!/^[a-z0-9]{4,}$/.test(qw)) continue;
    const limit = qw.length >= 7 ? 2 : 1;
    for (const hw of hayWords) {
      const d = editDistanceWithin(qw, hw, limit);
      if (d <= limit) {
        best = Math.max(best, d === 0 ? 40 : d === 1 ? 26 : 18);
      }
    }
  }
  return best;
}

export function fuzzyTextMatch(rawQuery: string, rawTarget: string): number {
  const q = rawQuery.trim().toLowerCase();
  const target = rawTarget.toLowerCase();
  if (!q) return 1;
  if (target.includes(q)) return target.startsWith(q) ? 100 : 80;
  const cq = compact(q);
  const ct = compact(target);
  if (!cq) return 1;
  if (ct.includes(cq)) return 75;
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((w) => target.includes(w) || ct.includes(compact(w)))) return 65;
  const sub = subsequenceScore(cq, ct);
  if (sub > 0) return sub;
  return latinTypoScore(tokens, target);
}

export function scorePanelEntry(
  rawQuery: string,
  rawTitle: string,
  rawKeywords: string,
  rawWhere: string,
): number {
  const qOrig = rawQuery.trim().toLowerCase();
  if (!qOrig) return 0;

  const qClean = stripQueryFillers(qOrig);
  const cqOrig = compact(qOrig);
  const cq = compact(qClean);
  const title = rawTitle.toLowerCase();
  const cTitle = compact(title);
  const text = `${rawTitle} ${rawKeywords} ${rawWhere}`.toLowerCase();
  const cText = compact(text);

  let score = 0;

  if (title.includes(qOrig) || (cqOrig && cTitle.includes(cqOrig))) {
    score += 130;
    if (title.startsWith(qOrig) || (cqOrig && cTitle.startsWith(cqOrig))) score += 20;
  } else if (cq && cTitle.includes(cq)) {
    score += 115;
    if (cTitle.startsWith(cq)) score += 15;
  }

  if (text.includes(qOrig) || (cqOrig && cText.includes(cqOrig))) score += 75;
  else if (cq && cText.includes(cq)) score += 65;

  const tokens = qClean.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((w) => text.includes(w) || cText.includes(compact(w)))) {
    score += 55 + tokens.filter((w) => title.includes(w) || cTitle.includes(compact(w))).length * 15;
  }

  const synTerms = expandSynonyms(qClean);
  if (synTerms.length > 0) {
    let synTitleHits = 0;
    let synTextHits = 0;
    for (const term of synTerms) {
      if (cTitle.includes(term)) synTitleHits++;
      else if (cText.includes(term)) synTextHits++;
    }
    if (synTitleHits > 0) score += 45 + Math.min(synTitleHits, 3) * 10;
    else if (synTextHits > 0) score += 32 + Math.min(synTextHits, 3) * 6;
  }

  if (cq.length >= 2) {
    const subTitle = subsequenceScore(cq, cTitle);
    const subText = subTitle > 0 ? 0 : subsequenceScore(cq, cText);
    if (subTitle > 0) score += subTitle + 15;
    else if (subText > 0) score += subText;
  }

  const typoTitle = latinTypoScore(tokens, title);
  const typoText = typoTitle > 0 ? 0 : latinTypoScore(tokens, text);
  if (typoTitle > 0) score += typoTitle + 12;
  else if (typoText > 0) score += typoText;

  return score;
}
