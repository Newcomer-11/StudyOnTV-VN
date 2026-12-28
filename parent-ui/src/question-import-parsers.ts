// Question bank field mapping, text cleaning, option extraction, and answer parsing (VI + EN).

export const QUESTION_TYPES: Record<string, string> = {
  single: 'single', singlechoice: 'single', radio: 'single', onechoice: 'single',
  multiple: 'multiple', multichoice: 'multiple', multiplechoice: 'multiple', checkbox: 'multiple', multianswer: 'multiple',
  boolean: 'boolean', judge: 'boolean', judgement: 'boolean', truefalse: 'boolean', tf: 'boolean',
  text: 'text', fill: 'text', blank: 'text', fillblank: 'text', fillintheblank: 'text',
  subjective: 'subjective', essay: 'subjective', shortanswer: 'subjective', qa: 'subjective',
};

export const STEM_KEYS = ['q', 'stem', 'question', 'questionText', 'title', 'content', 'text', 'câu hỏi', 'đề bài'];
export const OPTION_KEYS = ['a', 'options', 'choices', 'opts', 'option', 'items', 'lựa chọn', 'các đáp án'];
export const TIP_KEYS = ['tip', 'explanation', 'explain', 'analysis', 'answerAnalysis', 'giải thích', 'hướng dẫn'];
export const SUBJECT_KEYS = ['subject', 'môn', 'môn học'];
export const LEVEL_KEYS = ['level', 'grade', 'lớp', 'khối'];
export const BANK_KEYS = ['bank', 'bankName', 'bộ đề', 'ngân hàng đề'];
export const IMAGE_KEYS = ['image', 'imageUrl', 'img'];
export const IMAGES_KEYS = ['images', 'imageUrls', 'imgs'];
export const OPTION_IMAGES_KEYS = ['optionImages', 'option_images'];
export const AUDIO_KEYS = ['audio', 'audioUrl'];
export const LISTEN_KEYS = ['listen', 'listenText', 'listening'];
export const LANGUAGE_KEYS = ['language', 'lang'];

export const OWN_ANSWER_KEYS = ['correctIndices', 'correctIndex', 'correct_index', 'k'];
export const ANSWER_KEYS = ['answers', 'answer', 'correct', 'correctAnswer', 'correctAnswers', 'key', 'solution', 'đáp án', 'đáp án đúng', 'câu trả lời'];

const BLOCK_BREAK = /<br\b[^>]*>|<\/(?:p|div|li|tr|h[1-6])\b[^>]*>/gi;
const TAG = /<\/?(?:p|br|div|span|b|i|u|s|strong|em|sub|sup|li|ul|ol|table|tbody|tr|td|th|h[1-6])\b[^>]*>/gi;
const OPTION_LABEL = /^\s*(?:\(\s*[A-Za-z]\s*\)|[A-Za-z]\s*[.:)])\s*/;

export function lookup(item: any, keys: string[]): any {
  const lower: Record<string, string> = {};
  for (const key of Object.keys(item)) lower[key.toLowerCase()] = key;
  for (const key of keys) {
    const hit = lower[key.toLowerCase()];
    if (hit !== undefined && item[hit] !== undefined && item[hit] !== null) return item[hit];
  }
  return undefined;
}

export function clean(value: any): string {
  return String(value ?? '')
    .replace(TAG, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanMultiline(value: any): string {
  return String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(BLOCK_BREAK, '\n')
    .replace(TAG, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .split('\n')
    .map((line) => line.replace(/[^\S\n]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function textOf(value: any): string {
  if (value && typeof value === 'object') {
    return clean(value.text ?? value.content ?? value.label ?? value.value ?? value.option ?? value.title ?? value.name ?? '');
  }
  return clean(value);
}

export function stemOf(item: any): string {
  return cleanMultiline(lookup(item, STEM_KEYS));
}

function optionImagesRawOf(item: any, rawList?: any[]): string[] {
  const explicit = lookup(item, OPTION_IMAGES_KEYS);
  if (Array.isArray(explicit)) return explicit.map(clean);
  if (Array.isArray(rawList) && rawList.some((o) => o && typeof o === 'object' && (o.image || o.img || o.imageUrl))) {
    return rawList.map((o) => (o && typeof o === 'object' ? clean(o.image ?? o.img ?? o.imageUrl ?? '') : ''));
  }
  return [];
}

function finishOptions(list: any[], rawOptImgs: string[] = []): { options: string[]; optionImages: string[] } {
  const options = list.map(textOf).map((option) => option.replace(OPTION_LABEL, ''));
  const optImgs = options.map((_, i) => clean(rawOptImgs[i] ?? ''));
  while (options.length && !options[0] && !optImgs[0]) { options.shift(); optImgs.shift(); }
  while (options.length && !options[options.length - 1] && !optImgs[options.length - 1]) { options.pop(); optImgs.pop(); }
  return { options, optionImages: optImgs.some(Boolean) ? optImgs : [] };
}

export function optionsAndImagesOf(item: any): { options: string[]; optionImages: string[] } {
  let raw = lookup(item, OPTION_KEYS);
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    raw = Object.keys(raw).sort().map((key) => raw[key]);
  }
  if (Array.isArray(raw)) return finishOptions(raw, optionImagesRawOf(item, raw));
  const lettered: string[] = [];
  for (const letter of 'ABCDEFGH') {
    const value = lookup(item, [`option${letter}`, `option_${letter}`]);
    if (value === undefined || typeof value === 'object') break;
    lettered.push(value);
  }
  return lettered.length >= 2 ? finishOptions(lettered, optionImagesRawOf(item)) : { options: [], optionImages: [] };
}

function optionsOf(item: any): string[] {
  return optionsAndImagesOf(item).options;
}

function letterIndex(token: string): number {
  const s = token.trim();
  if (s.length !== 1) return -1;
  const code = s.toUpperCase().charCodeAt(0);
  if (code >= 65 && code <= 90) return code - 65;
  return -1;
}

export function boolOf(raw: any): boolean | null {
  if (typeof raw === 'boolean') return raw;
  if (Array.isArray(raw)) return raw.length === 1 ? boolOf(raw[0]) : null;
  const s = String(raw ?? '').trim().toLowerCase();
  if (['đúng', 'dung', '√', '✓', 'v', 't', 'true', 'yes', 'y', '1'].includes(s)) return true;
  if (['sai', '×', '✗', 'x', 'f', 'false', 'no', 'n', '0'].includes(s)) return false;
  return null;
}

function boolWord(raw: any): boolean | null {
  if (typeof raw === 'boolean') return raw;
  const s = String(raw ?? '').trim().toLowerCase();
  if (['1', '0'].includes(s)) return null;
  return boolOf(s);
}

export function detectNumbering(items: any[]): 'zero' | 'one' {
  let sawZero = false;
  let sawMax = false;
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    if (lookup(item, OWN_ANSWER_KEYS) !== undefined) continue;
    const raw = lookup(item, ANSWER_KEYS);
    const length = optionsOf(item).length;
    if (!length) continue;
    for (const token of Array.isArray(raw) ? raw : [raw]) {
      const n = typeof token === 'number' ? token : /^\d+$/.test(String(token ?? '').trim()) ? Number(token) : NaN;
      if (!Number.isFinite(n)) continue;
      if (n === 0) sawZero = true;
      if (n === length) sawMax = true;
    }
  }
  return sawMax && !sawZero ? 'one' : 'zero';
}

export function parseSelection(raw: any, options: string[], numbering: 'zero' | 'one'): number[] {
  let tokens: any[];
  if (Array.isArray(raw)) tokens = raw;
  else if (typeof raw === 'number') tokens = [raw];
  else if (typeof raw === 'string') {
    const s = raw.trim();
    if (!s) return [];
    const plain = s.replace(/[()\s]/g, '');
    if (/^[A-Za-z]+$/.test(plain) && plain.length > 1) tokens = plain.split('');
    else if (/^[A-Za-z]$/.test(plain)) tokens = [plain];
    else tokens = s.split(/[,;/|&]+/).map((p) => p.trim()).filter(Boolean);
  } else return [];
  const indices: number[] = [];
  for (const token of tokens) {
    if (typeof token === 'number') {
      if (Number.isInteger(token)) indices.push(numbering === 'one' ? token - 1 : token);
      continue;
    }
    const s = String(token ?? '').trim();
    const bare = s.replace(OPTION_LABEL, '').trim();
    const letter = letterIndex(s) >= 0 ? letterIndex(s) : letterIndex(bare);
    if (letter >= 0) { indices.push(letter); continue; }
    if (/^\d+$/.test(s)) { const n = Number(s); indices.push(numbering === 'one' ? n - 1 : n); continue; }
    const byText = options.findIndex((option) => !!option && (option === s || option === bare));
    if (byText >= 0) indices.push(byText);
  }
  return [...new Set(indices.filter((index) => index >= 0 && index < options.length))];
}

export function answerTexts(raw: any): string[] {
  if (Array.isArray(raw)) return raw.map(textOf).filter(Boolean);
  const s = clean(raw);
  if (!s) return [];
  return s.split(/[|;]/).map((part) => part.trim()).filter(Boolean);
}

export function languageOf(raw: any): string {
  const s = String(raw ?? '').trim().replace(/_/g, '-').toLowerCase();
  const map: Record<string, string> = {
    '': '', vi: 'vi-VN', 'vi-vn': 'vi-VN',
    en: 'en-US', 'en-us': 'en-US', 'en-gb': 'en-GB',
  };
  return map[s] ?? '';
}

export function difficultyOf(item: any): number {
  const raw = lookup(item, ['difficulty', 'stars', 'star']);
  const numeric = parseFloat(String(raw ?? ''));
  if (Number.isFinite(numeric)) return Math.min(5, Math.max(1, Math.round(numeric)));
  const word = String(raw ?? '').trim().toLowerCase();
  if (['dễ', 'easy', 'low'].includes(word)) return 2;
  if (['trung bình', 'vừa', 'medium', 'normal'].includes(word)) return 3;
  if (['khó', 'high', 'hard', 'difficult'].includes(word)) return 4;
  return 2;
}

export function typeOf(item: any, options: string[], answer: any, numbering: 'zero' | 'one'): string {
  const declared = lookup(item, ['type', 'loại câu hỏi', 'dạng câu', 'questionType']);
  const key = String(declared ?? '').toLowerCase().replace(/[\s_\-]/g, '');
  if (key && QUESTION_TYPES[key]) return QUESTION_TYPES[key];
  if (key) {
    if (options.length >= 2 && ['choice', 'pick'].includes(key)) {
      return parseSelection(answer, options, numbering).length > 1 ? 'multiple' : 'single';
    }
    throw new Error(`Không hỗ trợ dạng câu hỏi: ${declared}`);
  }
  if (options.length >= 2) return parseSelection(answer, options, numbering).length > 1 ? 'multiple' : 'single';
  if (boolWord(answer) !== null) return 'boolean';
  if (clean(answer)) return 'text';
  throw new Error('Thiếu lựa chọn và đáp án, không thể xác định dạng câu hỏi');
}
