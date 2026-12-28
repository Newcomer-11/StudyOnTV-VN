import { t } from '@/i18n';
import type { PageId, ProgressTab, RuleTopicId, SectionId } from './app-route';
import { scorePanelEntry } from './panel-search-match';

export type SearchEntry = {
  id: string;
  page: PageId;
  sub?: SectionId | RuleTopicId;
  progressTab?: ProgressTab;
  anchor?: string;
  hideInLocalOnly?: boolean;
  where: string;
  title: string;
  keywords: string;
};

const whereSettings = (sectionTitleKey: string) => `${t('v4.navSettings')} · ${t(sectionTitleKey)}`;
const whereProgress = (tabTitleKey: string) => `${t('nav.t012')} · ${t(tabTitleKey)}`;
const whereRules = (topicTitleKey: string) => `${t('v4.navRules')} · ${t(topicTitleKey)}`;

export const searchEntries: SearchEntry[] = [
  // Today & Learning Progress
  { id: 'home', page: 'remote', get where() { return t('v4.navToday'); }, get title() { return t('app.t044'); }, get keywords() { return t('app.t045'); } },
  { id: 'home-unlock', page: 'remote', get where() { return t('v4.navToday'); }, get title() { return t('app.t047'); }, get keywords() { return `${t('app.t048')} khóa ngay mở khóa tạm thời không giới hạn unlock lock`; } },
  { id: 'home-stars', page: 'remote', anchor: 'setting-star-wallet', get where() { return t('v4.navToday'); }, get title() { return t('stars.cardTitle'); }, get keywords() { return `${t('stars.cardTitle')} ${t('stars.awardBtn')} ví sao thưởng đổi phút star wallet reward`; } },
  { id: 'records', page: 'records', progressTab: 'diagnosis', get where() { return t('nav.t012'); }, get title() { return t('app.t083'); }, get keywords() { return `${t('app.t084')} ${t('app.t051')}`; } },

  // Question Bank
  { id: 'study-banks', page: 'bank', get where() { return t('v4.navStudy'); }, get title() { return t('app.t069'); }, get keywords() { return t('app.t070'); } },
  { id: 'study-import', page: 'bank', get where() { return t('v4.navStudy'); }, get title() { return t('app.t072'); }, get keywords() { return t('app.t073'); } },
  { id: 'study-ai', page: 'bank', get where() { return t('v4.navStudy'); }, get title() { return t('app.t075'); }, get keywords() { return t('app.t076'); } },
  { id: 'study-wrong', page: 'records', progressTab: 'wrong', get where() { return whereProgress('v4.studyTabWrong'); }, get title() { return t('app.t079'); }, get keywords() { return t('app.t080'); } },
  { id: 'study-grading', page: 'records', progressTab: 'grading', get where() { return whereProgress('v4.studyTabGrading'); }, get title() { return t('app.t081'); }, get keywords() { return t('app.t082'); } },

  // Rules
  { id: 'rules-main', page: 'rules', get where() { return t('v4.navRules'); }, get title() { return `${t('v4.rulesModeEarn')} / ${t('v4.rulesModeGoal')} / ${t('v4.rulesModeStudyOnly')}`; }, get keywords() { return `${t('app.t053')} ${t('app.t056')} ${t('rules.dailyFreeAfterQuestions')} học đổi giờ xem tv tự do khóa màn hình earn quota rules`; } },
  { id: 'rules-weekend-daily', page: 'rules', anchor: 'setting-weekend-daily', get where() { return t('v4.navRules'); }, get title() { return t('rules.weekendDailyTitle'); }, get keywords() { return `${t('rules.weekendDailyTitle')} cuối tuần ngày lễ ngày thường giới hạn ngày weekend holiday`; } },
  { id: 'rules-extra-time', page: 'rules', anchor: 'setting-extra-time', get where() { return t('v4.navRules'); }, get title() { return t('v4.rulesExtraTime'); }, get keywords() { return `${t('rules.t052')} ${t('rules.t102')} ${t('rules.t103')} ${t('rules.starRewardTitle')} ${t('rules.questionTimeLimitTitle')} độ khó sao thưởng phạt thời gian mỗi câu bonus penalty timer star`; } },
  { id: 'rules-study-levels', page: 'rules', sub: 'quiz', anchor: 'setting-study-levels', get where() { return whereRules('v4.ruleTopicQuiz'); }, get title() { return t('levels.sectionTitle'); }, get keywords() { return `${t('levels.sectionTitle')} ${t('levels.wrongReviewTitle')} ải học tập chọn bài ôn câu sai study levels stages`; } },
  { id: 'rules-type-mix', page: 'rules', sub: 'quiz', anchor: 'setting-type-mix', get where() { return whereRules('v4.ruleTopicQuiz'); }, get title() { return t('rules.typeMixTitle'); }, get keywords() { return `${t('rules.typeMixTitle')} dạng câu tỷ lệ trắc nghiệm điền khuyết tự luận question type mix ratio`; } },
  { id: 'rules-rest', page: 'rules', sub: 'when', anchor: 'setting-rest', get where() { return whereRules('v4.ruleTopicWhen'); }, get title() { return t('rules.t046'); }, get keywords() { return `${t('rules.t122')} ${t('v4.rulesGuardSection')} bảo vệ mắt nghỉ ngơi nghỉ bắt buộc eye care rest`; } },
  { id: 'rules-auto-next', page: 'rules', sub: 'quiz', anchor: 'setting-auto-next', get where() { return whereRules('v4.ruleTopicQuiz'); }, get title() { return t('rules.autoNextSeconds'); }, get keywords() { return `${t('rules.autoNextSeconds')} tự chuyển câu câu tiếp theo auto next`; } },
  { id: 'rules-sound-effects', page: 'rules', sub: 'quiz', anchor: 'setting-sound-effects', get where() { return whereRules('v4.ruleTopicQuiz'); }, get title() { return t('rules.soundEffects'); }, get keywords() { return `${t('rules.soundEffects')} hiệu ứng âm thanh âm báo sound`; } },

  // Device & Appearance
  { id: 'device-remote', page: 'settings', get where() { return t('v4.navSettings'); }, get title() { return t('app.t139'); }, get keywords() { return `${t('app.t139')} âm lượng tắt tiếng điều khiển adb remote volume`; } },
  { id: 'set-children', page: 'settings', sub: 'children', get where() { return whereSettings('children.t023'); }, get title() { return t('app.t011'); }, get keywords() { return t('app.t012'); } },
  { id: 'set-speech', page: 'settings', sub: 'ai', anchor: 'setting-speech', get where() { return whereSettings('v4.settingsAi'); }, get title() { return t('devices.t010'); }, get keywords() { return `${t('app.t014')} ${t('app.t020')} ${t('app.t022')}`; } },
  { id: 'set-speech-auto', page: 'rules', sub: 'quiz', anchor: 'setting-auto-read', get where() { return whereRules('v4.ruleTopicQuiz'); }, get title() { return t('app.t015'); }, get keywords() { return `${t('app.t016')} ${t('app.t018')}`; } },
  { id: 'set-countdown', page: 'rules', sub: 'look', anchor: 'setting-countdown', get where() { return whereRules('v4.ruleTopicLook'); }, get title() { return `${t('rules.t043')} / ${t('rules.t044')}`; }, get keywords() { return `${t('rules.t043')} ${t('rules.t044')} ${t('rules.t109')} đếm ngược góc màn hình countdown`; } },
  { id: 'set-font', page: 'rules', sub: 'look', anchor: 'setting-font-scale', get where() { return whereRules('v4.ruleTopicLook'); }, get title() { return t('rules.t035'); }, get keywords() { return `${t('rules.t035')} cỡ chữ phóng to thu nhỏ font size scale`; } },
  { id: 'set-display', page: 'rules', sub: 'look', anchor: 'setting-theme', get where() { return whereRules('v4.ruleTopicLook'); }, get title() { return t('app.t027'); }, get keywords() { return t('app.t028'); } },
  { id: 'set-learning-style', page: 'rules', sub: 'look', anchor: 'setting-learning-style', get where() { return whereRules('v4.ruleTopicLook'); }, get title() { return t('rules.learningStyle'); }, get keywords() { return `${t('rules.styleLines')} ${t('rules.styleSplit')} ${t('rules.styleCards')} ${t('rules.styleBook')} giao diện phong cách theme style`; } },
  { id: 'set-learning-color', page: 'rules', sub: 'look', anchor: 'setting-learning-color', get where() { return whereRules('v4.ruleTopicLook'); }, get title() { return t('rules.learningColor'); }, get keywords() { return `${t('rules.colorGreen')} ${t('rules.colorTeal')} ${t('rules.colorBlue')} ${t('rules.colorViolet')} ${t('rules.colorClay')} ${t('rules.colorHoney')} ${t('rules.colorMono')} màu sắc phối màu color`; } },
  { id: 'set-language', page: 'settings', sub: 'about', anchor: 'setting-language', get where() { return whereSettings('v4.settingsAboutUpdate'); }, get title() { return t('settings.language.label'); }, get keywords() { return t('app.searchLanguageKeywords'); } },
  { id: 'set-ai', page: 'settings', sub: 'ai', anchor: 'setting-ai', get where() { return whereSettings('v4.settingsAi'); }, get title() { return t('app.t041'); }, get keywords() { return t('app.t042'); } },
  { id: 'set-auto-refill', page: 'bank', anchor: 'setting-auto-bank', get where() { return t('v4.navStudy'); }, get title() { return t('automation.t007'); }, get keywords() { return `${t('app.t078')} ${t('automation.dailyRefill')} tự động bổ sung câu hỏi daily refill`; } },
  { id: 'set-device', page: 'settings', sub: 'device', anchor: 'setting-device', get where() { return whereSettings('v4.settingsDevice'); }, get title() { return t('app.t006'); }, get keywords() { return t('app.t007'); } },
  { id: 'set-keepalive', page: 'settings', sub: 'device', anchor: 'setting-keepalive', get where() { return whereSettings('v4.settingsDevice'); }, get title() { return t('app.t024'); }, get keywords() { return t('app.t025'); } },
  { id: 'set-security', page: 'settings', sub: 'security', anchor: 'setting-security', get where() { return whereSettings('v4.settingsSecurity'); }, get title() { return t('app.t032'); }, get keywords() { return t('app.t033'); } },
  { id: 'set-backup', page: 'settings', sub: 'security', anchor: 'setting-backup', get where() { return whereSettings('v4.settingsSecurity'); }, get title() { return t('app.t008'); }, get keywords() { return t('app.t009'); } },
  { id: 'set-update', page: 'settings', sub: 'about', anchor: 'setting-update', hideInLocalOnly: true, get where() { return whereSettings('v4.settingsAboutUpdate'); }, get title() { return t('device.t191'); }, get keywords() { return t('app.t030'); } },
  { id: 'set-sources', page: 'bank', anchor: 'setting-bank-sources', get where() { return t('v4.navStudy'); }, get title() { return t('v4.advancedSources'); }, get keywords() { return `${t('app.t078')} nguồn đề liên kết remote source url`; } },
  { id: 'set-devices', page: 'settings', sub: 'security', anchor: 'setting-sync', get where() { return whereSettings('v4.settingsSecurity'); }, get title() { return `${t('v4.advancedSync')} · ${t('app.t088')}`; }, get keywords() { return `${t('app.t086')} ${t('app.t089')} multi device sync`; } },
  { id: 'set-integration', page: 'settings', sub: 'security', anchor: 'setting-integration', get where() { return whereSettings('v4.settingsSecurity'); }, get title() { return t('v4.advancedWebhookMcp'); }, get keywords() { return `${t('app.t035')} ${t('app.t036')} ${t('device.t079')} ${t('app.t037')} mcp`; } },
  { id: 'set-logs', page: 'settings', sub: 'security', anchor: 'setting-logs', get where() { return whereSettings('v4.settingsSecurity'); }, get title() { return t('v4.advancedLogs'); }, get keywords() { return t('app.t039'); } },

  // Rule topics
  { id: 'adv-quiz', page: 'rules', sub: 'quiz', anchor: 'setting-adv-quiz', get where() { return whereRules('v4.ruleTopicQuiz'); }, get title() { return `${t('rules.t085')} / ${t('rules.t072')}`; }, get keywords() { return `${t('app.t056')} thứ tự câu hỏi ngẫu nhiên ưu tiên câu mới question order`; } },
  { id: 'adv-memory', page: 'rules', sub: 'review', anchor: 'setting-adv-memory', get where() { return whereRules('v4.ruleTopicReview'); }, get title() { return `${t('app.t064')} / ${t('rules.t025')}`; }, get keywords() { return `học trước làm sau thẻ ghi nhớ memorize flashcard ${t('app.t065')} lặp lại ngắt quãng spaced repetition ebbinghaus`; } },
  { id: 'adv-scope', page: 'bank', anchor: 'setting-adv-scope', get where() { return t('v4.navStudy'); }, get title() { return t('rules.t074'); }, get keywords() { return `${t('app.t062')} chọn môn theo lớp grade subjects`; } },
  { id: 'adv-time', page: 'rules', sub: 'when', anchor: 'setting-adv-time', get where() { return whereRules('v4.ruleTopicWhen'); }, get title() { return t('v4.advancedSchedule'); }, get keywords() { return `${t('app.t058')} ${t('app.t059')} schedule holiday`; } },
  { id: 'adv-guard', page: 'rules', sub: 'apps', anchor: 'setting-adv-guard', get where() { return whereRules('v4.ruleTopicApps'); }, get title() { return t('v4.advancedAppGuard'); }, get keywords() { return `${t('app.t068')} ${t('rules.appAccessLabel')} ${t('rules.appDailyLimitTitle')} ${t('rules.lockScreenAudio')} danh sách trắng danh sách đen chặn ứng dụng âm thanh khóa màn hình whitelist blacklist lock screen audio`; } },
  { id: 'adv-rare', page: 'rules', sub: 'quiz', anchor: 'setting-adv-rare', get where() { return whereRules('v4.ruleTopicQuiz'); }, get title() { return t('rules.t095'); }, get keywords() { return `${t('rules.t097')} ${t('rules.t098')} video học tập video`; } },
];

export function searchHits(query: string, localOnly = false): SearchEntry[] {
  const q = query.trim();
  if (!q) return [];
  return searchEntries
    .filter((entry) => !localOnly || !entry.hideInLocalOnly)
    .map((entry) => ({
      entry,
      score: scorePanelEntry(q, entry.title, entry.keywords, entry.where),
    }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((hit) => hit.entry);
}
