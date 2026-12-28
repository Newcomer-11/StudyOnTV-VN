import {z} from 'zod';
const count=(min:number,max:number)=>z.coerce.number({invalid_type_error:'Vui lòng nhập số hợp lệ'}).int('Vui lòng nhập số nguyên').min(min,`Tối thiểu ${min}`).max(max,`Tối đa ${max}`);
export const timePattern=/^([01]\d|2[0-3]):[0-5]\d$/;
const minute=z.string().regex(timePattern,'Vui lòng chọn thời gian hợp lệ (đến từng phút)');
const weekDays=z.array(z.coerce.number().int().min(0).max(6)).min(1,'Vui lòng chọn ít nhất một ngày').max(7);
const sameTime=(v:{start?:string,end?:string},ctx:z.RefinementCtx)=>{
 if(v.start!==undefined&&v.start===v.end)ctx.addIssue({code:'custom',path:['end'],message:'Giờ bắt đầu và kết thúc không được trùng nhau'});
};
/** 网课时段：days 用真实星期几（0=周一 … 6=周日），不受节假日按周日规则影响。 */
export const timePointSchema=z.object({id:z.string().default(''),name:z.string().trim().min(1,'Vui lòng nhập tên').max(20,'Tên tối đa 20 ký tự'),days:weekDays,start:minute,end:minute,mode:z.enum(['free','counted']).default('free'),dailyMinutes:count(1,480).optional()}).superRefine((v,ctx)=>{
 sameTime(v,ctx);
 if(v.mode==='counted'&&v.dailyMinutes===undefined)ctx.addIssue({code:'custom',path:['dailyMinutes'],message:'Tính vào hạn mức cần nhập từ 1–480 phút'});
});
export const exemptWindowSchema=z.object({id:z.string().default(''),name:z.string().trim().min(1,'Vui lòng nhập tên').max(20,'Tên tối đa 20 ký tự'),days:weekDays,start:minute,end:minute}).superRefine(sameTime);
export type TimePoint=z.infer<typeof timePointSchema>;
export type ExemptWindow=z.infer<typeof exemptWindowSchema>;
/** 时区可选项（值 = IANA 名称），与 Android 端 DeviceClock.ZONES 保持一致；空 = 跟随设备 */
export const zoneOptions:[string,string][]=[['','Theo thiết bị'],['Asia/Ho_Chi_Minh','Việt Nam (GMT+7)'],['Asia/Bangkok','Thái Lan (GMT+7)'],['UTC','UTC'],['Asia/Singapore','Singapore'],['Asia/Shanghai','Trung Quốc · Bắc Kinh'],['Asia/Tokyo','Nhật Bản'],['Asia/Seoul','Hàn Quốc'],['Asia/Dubai','Dubai'],['Europe/London','Anh'],['Europe/Paris','Pháp / Trung Âu'],['Europe/Berlin','Đức'],['Europe/Moscow','Moscow'],['America/New_York','Mỹ (Miền Đông)'],['America/Chicago','Mỹ (Miền Trung)'],['America/Denver','Mỹ (Miền Núi)'],['America/Los_Angeles','Mỹ (Miền Tây)'],['America/Sao_Paulo','São Paulo'],['Australia/Sydney','Sydney'],['Pacific/Auckland','Auckland']];
const zoneIds=[...zoneOptions.map(([value])=>value),'Asia/Hong_Kong','Asia/Taipei'];
export const QUESTION_TYPES = ['single', 'multiple', 'boolean', 'text', 'subjective'] as const;
export type QuestionTypeKey = (typeof QUESTION_TYPES)[number];
export const defaultTypeMixWeights: Record<QuestionTypeKey, number> = {
 single: 5,
 multiple: 2,
 boolean: 1,
 text: 1,
 subjective: 1,
};
/** 学习页主色，取值与 app/web 的 study-colors.js 一致 */
export const LEARNING_COLORS=['green','teal','blue','violet','clay','honey','mono'] as const;
export const LEARNING_STYLES=['lines','split','cards','book','playful'] as const;
export const AVATAR_IDS=['cloud','cat','dog','panda','bunny','dino','owl','fox','koala','astronaut','unicorn','dolphin','robot'] as const;
export const appPackagePattern=/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/;
const appDailyLimitsSchema=z.record(z.string(),count(1,480)).superRefine((v,ctx)=>{
 const keys=Object.keys(v);
 if(keys.length>100)ctx.addIssue({code:'custom',message:'Tối đa 100 ứng dụng'});
 for(const key of keys){
  if(!appPackagePattern.test(key)||key.length>200)ctx.addIssue({code:'custom',path:[key],message:'Định dạng tên gói ứng dụng không hợp lệ'});
 }
}).default({});
export const ruleSchema=z.object({
 supervisionEnabled:z.boolean().default(true),
 memorizeFirst:z.boolean().default(false),
 autoRead:z.boolean().default(false),
 readScope:z.enum(['question','questionOptions','questionOptionsAnswer']).default('question'),
 spacedScope:z.enum(['all','wrong_only']).default('all'),
 dailyMinutes:count(1,480),weekendDailyEnabled:z.boolean().default(false),weekendDailyMinutes:count(1,480).default(60),typeMixEnabled:z.boolean().default(false),typeMixWeights:z.record(z.string(),count(0,10)).default(defaultTypeMixWeights),ext:z.record(z.string(),z.unknown()).default({}),sessionMinutes:count(1,120),questionsPerRound:count(1,100),roundsPerDay:count(1,100),passRatio:z.coerce.number().gt(0).max(1),playMode:z.enum(['round','streak','practice','count']),timezone:z.string().default('').refine(v=>zoneIds.includes(v),{message:'Múi giờ không được hỗ trợ'}),allDay:z.boolean(),windowStart:z.string(),windowEnd:z.string(),extraEnabled:z.boolean(),wrongThreshold:count(1,100),extraQuestions:count(1,100),difficultyRewardEnabled:z.boolean(),difficultyRewards:z.record(z.coerce.number().min(0.1).max(120)),difficultyPenalties:z.record(z.coerce.number().min(0).max(60)).default({1:0,2:0,3:0,4:0,5:0}),questionTimeLimitSec:count(0,300).refine(v=>v===0||v>=10,{message:'Đặt 0 (tắt) hoặc 10–300 giây'}).default(0),minUnlockMinutes:count(0,120).default(0),maxRoundRewardMinutes:count(0,180).default(0),starRewardEnabled:z.boolean().default(false),minutesPerStar:count(1,60).default(5),spacedRepetitionEnabled:z.boolean(),coverageFirst:z.boolean().default(true),newFirst:z.boolean().default(false),wrongFirst:z.boolean().default(false),scheduleMode:z.enum(['allow','control']),blockSettingsDuringControl:z.boolean().default(true),shuffleOptions:z.boolean().default(true),showCountdown:z.boolean().default(true),countdownPosition:z.enum(['top-right','top-left','bottom-right','bottom-left']).default('top-right'),weekSlots:z.array(z.string().regex(/^[01]{48}$/)).length(7),holidayMode:z.enum(['sunday','normal']).default('sunday'),quizSubjects:z.array(z.string()).default([]),quizLevels:z.array(z.string()).default([]),gradeSubjects:z.record(z.string(),z.array(z.string())).default({}),dailyFreeMinutes:count(0,120).default(0),dailyFreeAfterQuestions:count(0,500).default(0),autoNextSeconds:count(0,30).default(0),soundEffects:z.boolean().default(false),voiceFeedbackEnabled:z.boolean().default(true),bootFreeMinutes:count(0,120).default(0),bootFreeIntervalMinutes:count(0,1440).default(0),dailyLimitEnabled:z.boolean().default(true),roundsLimitEnabled:z.boolean().default(true),restEnabled:z.boolean().default(false),restWatchMinutes:count(1,480).default(40),restMinutes:count(1,120).default(10),wrongReviewSeconds:count(0,300).default(0),wrongAnswerNext:z.boolean().default(false),fontScale:count(75,200).default(100),learningColor:z.enum(LEARNING_COLORS).default('green'),learningStyle:z.enum(LEARNING_STYLES).default('lines'),avatarId:z.enum(AVATAR_IDS).default('cloud'),childSelectLevel:z.boolean().default(false),trafficAssistEnabled:z.boolean().default(false),backgroundAnchorEnabled:z.boolean().default(true),forceFullscreenGate:z.boolean().default(false),lockScreenAudioEnabled:z.boolean().default(false),allowQuizUnlock:z.boolean().default(false),watchWhitelist:z.array(z.string().regex(appPackagePattern,'Định dạng tên gói ứng dụng không hợp lệ')).max(100,'Tối đa 100 ứng dụng').default([]),appAccessMode:z.enum(['none','blacklist','allowlist']).default('none'),restrictedApps:z.array(z.string().regex(appPackagePattern,'Định dạng tên gói ứng dụng không hợp lệ')).max(100,'Tối đa 100 ứng dụng').default([]),appDailyLimits:appDailyLimitsSchema,quizBanks:z.array(z.string()).default([]),learningContent:z.enum(['quiz','video','alternate']).default('quiz'),educationalVideos:z.array(z.string().url()).max(50).default([]),videoMinutes:count(1,30).default(1),videoPlayOrder:z.enum(['sequence','random']).default('sequence'),timePoints:z.array(timePointSchema).max(50,'Tối đa 50 khung giờ học trực tuyến').default([]),exemptWindows:z.array(exemptWindowSchema).max(50,'Tối đa 50 khung giờ miễn kiểm soát').default([])
}).superRefine((c,ctx)=>{if(c.learningContent!=='quiz'&&!c.educationalVideos.length)ctx.addIssue({code:'custom',path:['educationalVideos'],message:'Chế độ video cần ít nhất một đường dẫn video trực tiếp'});if(c.educationalVideos.some(url=>!/^https?:\/\//.test(url)))ctx.addIssue({code:'custom',path:['educationalVideos'],message:'Vui lòng dùng liên kết video HTTP/HTTPS'});if(!c.allDay){if(!timePattern.test(c.windowStart))ctx.addIssue({code:'custom',path:['windowStart'],message:'Vui lòng chọn giờ bắt đầu hợp lệ'});if(!timePattern.test(c.windowEnd))ctx.addIssue({code:'custom',path:['windowEnd'],message:'Vui lòng chọn giờ kết thúc hợp lệ'});if(timePattern.test(c.windowStart)&&c.windowStart===c.windowEnd)ctx.addIssue({code:'custom',path:['windowEnd'],message:'Giờ bắt đầu và kết thúc không được trùng nhau; để áp dụng cả ngày hãy bật «Cả ngày»'});}});
export type Rules=z.infer<typeof ruleSchema>;
export const defaults:Rules={supervisionEnabled:true,memorizeFirst:false,autoRead:false,readScope:'question',spacedScope:'all',dailyMinutes:40,weekendDailyEnabled:false,weekendDailyMinutes:60,typeMixEnabled:false,typeMixWeights:{...defaultTypeMixWeights},ext:{},sessionMinutes:10,questionsPerRound:5,roundsPerDay:3,passRatio:.6,playMode:'round',timezone:'',allDay:true,windowStart:'18:30',windowEnd:'20:00',extraEnabled:true,wrongThreshold:3,extraQuestions:2,difficultyRewardEnabled:false,difficultyRewards:{1:1,2:2,3:3,4:4,5:5},difficultyPenalties:{1:0,2:0,3:0,4:0,5:0},questionTimeLimitSec:0,minUnlockMinutes:0,maxRoundRewardMinutes:0,starRewardEnabled:false,minutesPerStar:5,spacedRepetitionEnabled:false,coverageFirst:true,newFirst:false,wrongFirst:false,scheduleMode:'allow',blockSettingsDuringControl:true,shuffleOptions:true,showCountdown:true,countdownPosition:'top-right',weekSlots:Array(7).fill('1'.repeat(48)),holidayMode:'sunday',quizSubjects:[],quizLevels:[],gradeSubjects:{} as Record<string,string[]>,dailyFreeMinutes:0,dailyFreeAfterQuestions:0,autoNextSeconds:0,soundEffects:false,voiceFeedbackEnabled:true,bootFreeMinutes:0,bootFreeIntervalMinutes:0,dailyLimitEnabled:true,roundsLimitEnabled:true,restEnabled:false,restWatchMinutes:40,restMinutes:10,wrongReviewSeconds:0,wrongAnswerNext:false,fontScale:100,learningColor:'green',learningStyle:'lines',avatarId:'cloud',childSelectLevel:false,trafficAssistEnabled:false,backgroundAnchorEnabled:true,forceFullscreenGate:false,lockScreenAudioEnabled:false,allowQuizUnlock:false,watchWhitelist:[],appAccessMode:'none',restrictedApps:[],appDailyLimits:{},quizBanks:[],learningContent:'quiz',educationalVideos:[],videoMinutes:1,videoPlayOrder:'sequence',timePoints:[],exemptWindows:[]};
export function normalizeTypeMixWeights(raw:unknown):Record<string,number>{
 const src=raw&&typeof raw==='object'&&!Array.isArray(raw)?(raw as Record<string,unknown>):{};
 const out:Record<string,number>={};
 for(const key of QUESTION_TYPES){
  const n=Number(src[key]);
  out[key]=Number.isFinite(n)?Math.min(10,Math.max(0,Math.round(n))):defaultTypeMixWeights[key];
 }
 return out;
}
/** 归一化按年级设置的科目映射（ST-604）：去除空年级键、去重并清洗空白科目名。 */
export function normalizeGradeSubjects(raw:unknown):Record<string,string[]>{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 const out:Record<string,string[]>={};
 for(const [rawKey,rawVal] of Object.entries(raw as Record<string,unknown>)){
  const key=rawKey.trim();
  if(!key)continue;
  const list=Array.isArray(rawVal)?rawVal:[];
  const seen=new Set<string>();
  const cleaned:string[]=[];
  for(const item of list){
   if(typeof item!=='string')continue;
   const subject=item.trim();
   if(!subject||seen.has(subject))continue;
   seen.add(subject);
   cleaned.push(subject);
  }
  out[key]=cleaned;
 }
 return out;
}
/** 归一化旧配置中的网课时段：mode === 'counted' 时补齐默认 60 分钟并夹紧到 1–480。 */
export function normalizeTimePoints(points:unknown):TimePoint[]{
 if(!Array.isArray(points))return [];
 return points.map(raw=>{
  const item=raw as TimePoint;
  if(item?.mode!=='counted')return item;
  const n=item.dailyMinutes===undefined||item.dailyMinutes===null||(item.dailyMinutes as unknown)===''?NaN:Number(item.dailyMinutes);
  const dailyMinutes=Number.isFinite(n)?Math.min(480,Math.max(1,Math.round(n))):60;
  return {...item,dailyMinutes};
 });
}
export function normalizeAppDailyLimits(raw:unknown):Record<string,number>{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 const out:Record<string,number>={};
 let countItems=0;
 for(const [rawKey,rawVal] of Object.entries(raw as Record<string,unknown>)){
  const pkg=rawKey.trim();
  if(!pkg||pkg.length>200||!appPackagePattern.test(pkg))continue;
  const n=Number(rawVal);
  if(!Number.isFinite(n))continue;
  const minutes=Math.min(480,Math.max(1,Math.round(n)));
  if(!(pkg in out)){
   countItems++;
   if(countItems>100)break;
  }
  out[pkg]=minutes;
 }
 return out;
}
export function normalizeRules(config?:Partial<Rules>|null):Rules{
 const merged={...defaults,...(config||{})};
 const validReadScopes=['question','questionOptions','questionOptionsAnswer'] as const;
 const readScope=validReadScopes.includes(merged.readScope as any)?merged.readScope:'question';
 const validAccessModes=['none','blacklist','allowlist'] as const;
 const appAccessMode=validAccessModes.includes(merged.appAccessMode as any)?merged.appAccessMode:'none';
 const learningColor=LEARNING_COLORS.includes(merged.learningColor)?merged.learningColor:'green';
 const learningStyle=LEARNING_STYLES.includes(merged.learningStyle)?merged.learningStyle:'lines';
 const avatarId=AVATAR_IDS.includes(merged.avatarId as any)?merged.avatarId:'cloud';
 const ext=merged.ext&&typeof merged.ext==='object'&&!Array.isArray(merged.ext)?merged.ext:{};
 const wMin=Number(merged.weekendDailyMinutes);
 const weekendDailyMinutes=Number.isFinite(wMin)?Math.min(480,Math.max(1,Math.round(wMin))):60;
 const qTimeRaw=Number(merged.questionTimeLimitSec);
 const questionTimeLimitSec=Number.isFinite(qTimeRaw)&&qTimeRaw>=10?Math.min(300,Math.round(qTimeRaw)):0;
 const mpsRaw=Number(merged.minutesPerStar);
 const minutesPerStar=Number.isFinite(mpsRaw)?Math.min(60,Math.max(1,Math.round(mpsRaw))):5;
 const rawPen=merged.difficultyPenalties&&typeof merged.difficultyPenalties==='object'?merged.difficultyPenalties:{};
 const difficultyPenalties:Record<string,number>={1:0,2:0,3:0,4:0,5:0};
 for(const k of ['1','2','3','4','5']){const v=Number((rawPen as any)[k]);difficultyPenalties[k]=Number.isFinite(v)?Math.min(60,Math.max(0,v)):0;}
 return {...merged,learningColor,learningStyle,avatarId,autoRead:Boolean(merged.autoRead),soundEffects:Boolean(merged.soundEffects),voiceFeedbackEnabled:merged.voiceFeedbackEnabled!==false,lockScreenAudioEnabled:Boolean(merged.lockScreenAudioEnabled),weekendDailyEnabled:Boolean(merged.weekendDailyEnabled),weekendDailyMinutes,questionTimeLimitSec,starRewardEnabled:Boolean(merged.starRewardEnabled),minutesPerStar,difficultyPenalties,typeMixEnabled:Boolean(merged.typeMixEnabled),typeMixWeights:normalizeTypeMixWeights(merged.typeMixWeights),ext,readScope,appAccessMode,appDailyLimits:normalizeAppDailyLimits(merged.appDailyLimits),timePoints:normalizeTimePoints(merged.timePoints),gradeSubjects:normalizeGradeSubjects(merged.gradeSubjects)};
}
export function weekFrom(start:string,end:string){const chars=Array(48).fill('0');const min=(s:string)=>{const[h,m]=s.split(':').map(Number);return h*60+m;};const a=min(start),b=min(end);for(let i=0;i<48;i++){const t=i*30;if((a<b&&t>=a&&t<b)||(a>b&&(t>=a||t<b)))chars[i]='1';}return Array(7).fill(chars.join(''));}
export function segments(allDay:boolean,start:string,end:string){if(allDay)return[{left:0,width:100}];if(!timePattern.test(start)||!timePattern.test(end)||start===end)return[];const min=(s:string)=>{const [h,m]=s.split(':').map(Number);return h*60+m;};const s=min(start)/14.4,e=min(end)/14.4;return s<e?[{left:s,width:e-s}]:[{left:s,width:100-s},{left:0,width:e}];}
