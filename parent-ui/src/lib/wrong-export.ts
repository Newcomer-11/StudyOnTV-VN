import type { WrongQuestionItem } from '@/components/wrong-book/WrongQuestionCard';
import { exportFile, type ExportFileResult } from './file-export.ts';

export type WrongScope = 'current' | 'ever';

export interface WrongSubjectOverview {
  subject: string;
  accuracy: number;
  wrong: number;
  answered: number;
}

export interface WrongExportOptions {
  items: WrongQuestionItem[];
  scope: WrongScope;
  childName?: string;
  subject?: string;
  level?: string;
  keyword?: string;
  bySubject?: WrongSubjectOverview[];
  now?: Date;
}

const TYPE_NAMES: Record<string, string> = {
  single: 'Trắc nghiệm 1 đáp án',
  multiple: 'Trắc nghiệm nhiều đáp án',
  boolean: 'Đúng / Sai',
  text: 'Điền khuyết',
  subjective: 'Tự luận',
};

export function cleanWrongText(raw?: string | null): string {
  if (!raw) return '';
  return String(raw)
    .replace(/<img\b[^>]*>/gi, '[Có hình minh họa]')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function formatDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateTag(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

function scopeLabel(scope: WrongScope): string {
  return scope === 'ever' ? 'Tất cả câu từng sai' : 'Câu sai chưa thành thạo';
}

function subjectFilterLabel(subject?: string): string {
  if (!subject || subject === '__all__') return '';
  return subject === '__uncategorized__' ? 'Chưa phân loại' : subject;
}

function formatQuestionBlock(item: WrongQuestionItem, index: number): string {
  const typeLabel = TYPE_NAMES[item.type] || item.type || 'Câu hỏi';
  const tags = [item.subject || 'Chưa phân loại', item.level || '', typeLabel].filter(Boolean).join(' · ');
  const isRecovered = item.lastCorrect === true || item.lastCorrect === 1;
  const statusText = isRecovered ? 'Gần nhất đã đúng' : 'Chưa thành thạo';
  const wrongTimes = Math.max(1, Number(item.wrongCount) || 0);
  const answered = Math.max(wrongTimes, Number(item.answered) || 0);

  const lines: string[] = [];
  lines.push(`### ${index + 1}. [${tags}] Sai ${wrongTimes} lần / Tổng ${answered} lượt · ${statusText}`);
  lines.push(`**Câu hỏi**: ${cleanWrongText(item.q) || '(Không có đề bài)'}`);

  if (Array.isArray(item.options) && item.options.length > 0 && item.type !== 'text' && item.type !== 'subjective') {
    const cleanedOpts = item.options.map((opt, idx) => {
      const label = String.fromCharCode(65 + idx);
      const text = cleanWrongText(opt);
      return `- ${label}. ${text || '[Đáp án bằng hình]'}`;
    });
    lines.push('**Các lựa chọn**:');
    lines.push(...cleanedOpts);
  }

  const wrongAns = cleanWrongText(item.lastWrongAnswer);
  if (wrongAns) lines.push(`**Đáp án sai gần nhất của bé**: ${wrongAns}`);

  const ans = cleanWrongText(item.answer);
  if (ans) lines.push(`**Đáp án đúng**: ${ans}`);

  const exp = cleanWrongText(item.explain);
  if (exp) lines.push(`**Giải thích**: ${exp}`);

  return lines.join('\n');
}

function buildOverviewLines(opts: WrongExportOptions): string[] {
  const now = opts.now ?? new Date();
  const lines: string[] = [];
  const metaParts: string[] = [];
  if (opts.childName?.trim()) metaParts.push(`Bé: ${opts.childName.trim()}`);
  metaParts.push(`Phạm vi: ${scopeLabel(opts.scope)}`);
  metaParts.push(`Tổng ${opts.items.length} câu sai`);
  metaParts.push(`Thời điểm xuất: ${formatDate(now)}`);
  lines.push(`- ${metaParts.join(' | ')}`);

  const filters: string[] = [];
  const subj = subjectFilterLabel(opts.subject);
  if (subj) filters.push(`Môn=${subj}`);
  if (opts.level && opts.level !== '__all__') filters.push(`Lớp=${opts.level}`);
  if (opts.keyword?.trim()) filters.push(`Từ khóa=${opts.keyword.trim()}`);
  if (filters.length) lines.push(`- Bộ lọc: ${filters.join(', ')}`);

  const subjStats = (opts.bySubject || []).filter(s => s && Number(s.answered) > 0);
  if (subjStats.length > 0) {
    const summary = subjStats
      .map(s => `${s.subject} tỷ lệ đúng ${Math.round(Number(s.accuracy) || 0)}% (cần ôn ${Number(s.wrong) || 0} câu / đã làm ${Number(s.answered) || 0} lượt)`)
      .join('; ');
    lines.push(`- Tổng quan theo môn: ${summary}`);
  }
  return lines;
}

export function buildWrongAiPrompt(opts: WrongExportOptions): string {
  const sections: string[] = [
    'Dưới đây là danh sách các câu hỏi con tôi làm sai trên StudyOnTV. Hãy giúp tôi lập báo cáo phân tích lỗi sai rõ ràng, cụ thể bằng tiếng Việt:',
    '1. Phân loại theo môn học và chủ điểm kiến thức, chỉ ra 3–5 điểm kiến thức yếu nhất kèm số thứ tự câu hỏi tương ứng;',
    '2. Phân tích nguyên nhân hay mất điểm (nhầm khái niệm, đọc sót đề, tính/viết ẩu, chưa vững phương pháp...); nếu có mục «Đáp án sai gần nhất của bé» hãy chỉ rõ bé sai ở bước nào;',
    '3. Với các câu sai nhiều lần, đưa ra cách giảng dễ hiểu hoặc mẹo ghi nhớ để phụ huynh kèm con trực tiếp;',
    '4. Đề xuất kế hoạch ôn tập trong 1 tuần tới, mỗi ngày 5–10 phút dễ thực hiện.',
    '',
    '## Thông tin chung',
    ...buildOverviewLines(opts),
    '',
    '## Chi tiết câu sai',
    ...opts.items.map((item, idx) => formatQuestionBlock(item, idx)),
  ];
  return sections.join('\n');
}

export function buildWrongMarkdown(opts: WrongExportOptions): string {
  const subj = subjectFilterLabel(opts.subject);
  const titleParts = ['Danh sách phân tích câu sai', opts.childName?.trim() || '', subj].filter(Boolean);
  const sections: string[] = [
    `# ${titleParts.join(' · ')}`,
    '',
    ...buildOverviewLines(opts),
    '',
    '> Mẹo: Có thể gửi trực tiếp tệp này cho ChatGPT, Gemini hoặc DeepSeek để AI phân tích điểm yếu và lập kế hoạch ôn tập 1 tuần.',
    '',
    '## Chi tiết câu sai',
    '',
    opts.items.map((item, idx) => formatQuestionBlock(item, idx)).join('\n\n'),
    '',
  ];
  return sections.join('\n');
}

export function buildWrongExportFilename(opts: Pick<WrongExportOptions, 'childName' | 'subject' | 'now'>): string {
  const now = opts.now ?? new Date();
  const safe = (v?: string) => String(v || '').trim().replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '');
  const parts = ['wrong-questions', safe(opts.childName), safe(subjectFilterLabel(opts.subject)), formatDateTag(now)].filter(Boolean);
  return `${parts.join('-')}.md`;
}

export async function downloadMarkdownFile(content: string, filename: string): Promise<ExportFileResult> {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/markdown;charset=utf-8' });
  return exportFile({ filename, mimeType: 'text/markdown;charset=utf-8', blob });
}
