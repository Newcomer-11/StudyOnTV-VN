import {defaults} from './schema';
import {builtinProviders} from './ai-providers';
import {handlePreviewDictation} from './lib/dictation';
import math from '../../data/banks/math-100.json';

let configsByChild:Record<string,any>={'':{...defaults,autoRead:true,readScope:'questionOptions',quizBanks:['Toán Lớp 2','Ca dao Tiếng Việt'],version:1},c2:{...defaults,autoRead:false,readScope:'question',quizBanks:['Từ vựng Tiếng Anh'],version:1}};
const activeConfig=(childId:string)=>{if(!configsByChild[childId])configsByChild[childId]={...defaults,version:1};return configsByChild[childId];};
let learning:any={usedMinutes:18,remainingSeconds:720,roundsDoneToday:1,extraPool:2,reason:'',free:false,override:null};
let extraQueueIds:string[]=['preview-0'];
const previewBanks=['Ca dao Tiếng Việt','Từ vựng Tiếng Anh','Toán Lớp 2'],previewSubjects=['Tiếng Việt','Tiếng Anh','Toán'];
let questions:any[]=math.items.slice(0,12).map((q,i)=>({...q,id:'preview-'+i,type:'single',bank:previewBanks[i%3],subject:previewSubjects[i%3],level:i%3===1?'Lớp 3':'Lớp 2',difficulty:1+(i%3),enabled:true,a:q.a.map(String),
 stats:{presented:i%3+1,answered:i%3+1,correct:i%4===0?0:i%3+1,lastCorrect:i%4===0?false:i%4===1?true:null}}));
let device:any={name:'TV Phòng khách · Xem trước',flavor:'tv',version:'0.6.10',runtimeVersion:'1.0.0',runtimeCode:1,runtimeSource:'builtin',ip:'127.0.0.1',port:5173,
 crashUpload:{consent:false,endpoint:'',builtInEndpoint:'',hasToken:false,builtInToken:false,pending:false},
 desktop:{supported:true,enabled:false,isDefault:false,homePackage:'com.android.tv.settings',homeLabel:'Màn hình chính'},
 monitor:{service:true,overlay:true,usage:true,accessibility:true,accessibilityEnabled:true,notificationListener:true,notificationListenerConnected:true,gate:false,screenOn:true,foregroundPackage:'com.example.video',lastTickSeconds:1,lastError:''},
 autostart:{known:true,ok:true,pending:false,via:'boot',startedAfterSeconds:12,bootBroadcast:true,uptimeMinutes:320,accessibility:true},
 keepalive:{ignoringBattery:true,notifications:true,usbDebugging:false,developerOptions:false,sdk:34,manufacturer:'Xiaomi',brand:'Xiaomi',model:'Mi TV 6',android:'12',
  brandTip:'TV Xiaomi: Cài đặt → Ứng dụng → Quản lý ứng dụng → StudyOnTV → Bật Tự khởi chạy; Tiết kiệm pin chọn «Không giới hạn»'}};
let grading:any={mode:'manual',passScore:60,provider:'deepseek',endpoint:'https://api.deepseek.com/v1',model:'deepseek-flash',vision:false,temperature:0,hasKey:false,providers:builtinProviders};
let integration:any={enabled:false,read:true,control:false,hasToken:false};
let remoteRelay:any={localOnly:false,enabled:false,relayUrl:'wss://relay.example.com/ws',defaultRelayUrl:'wss://relay.example.com/ws',pairCode:'',status:'disabled',connectedAt:0,lastError:'',onlineParents:0};
let dailyReport:any={enabled:false,channel:'auto',detectedChannel:'',hasUrl:false,urlHint:'',hasSecret:false,hour:21,minute:0,skipIfIdle:false,status:{}};
let speech:any={mode:'system',autoRead:false,readLanguage:'',readScope:'question',azureKeySet:false,aliyunSecretSet:false};
let children:any[]=[{id:'',name:'Bé 1',createdAt:Date.now()-86400000,active:true},{id:'c2',name:'Bé Bông',createdAt:Date.now(),active:false}];
let automation:any={sources:[],autoAi:false,dailyRefill:false,minimum:30,batch:10,masteryAttempts:5,masteryAccuracy:90,topic:'',types:['single','text'],running:false,status:{}};
let bankSources:any[]=[{name:'Kho đề chính thức',url:'https://cdn.jsdelivr.net/gh/chadyi/StudyOnTV-banks@main/index.json',official:true}];
const marketBanks=[
 {name:'Kiến thức vui 24 câu',subject:'Tổng hợp',level:'Tiểu học',count:24,author:'StudyOnTV',license:'CC BY 4.0',description:'Bộ câu hỏi kết hợp Tiếng Việt, Toán và Khoa học thú vị cho bé.',url:'https://cdn.jsdelivr.net/gh/chadyi/StudyOnTV-banks@main/banks/open-play.json',source:'Kho đề chính thức'},
 {name:'Tính nhẩm Lớp 2 (60 câu)',subject:'Toán',level:'Lớp 2',count:60,author:'Phụ huynh chia sẻ',license:'CC BY-SA 4.0',description:'Cộng trừ phạm vi 100 từ dễ đến khó.',url:'https://example.com/banks/math-2.json',source:'Phụ huynh chia sẻ'}
];
const previewFetchedBank={name:'Kiến thức vui',items:[
 {q:'Một năm có mấy mùa?',type:'single',a:['2 mùa','3 mùa','4 mùa','5 mùa'],k:2,difficulty:1,subject:'Khoa học',level:'Tiểu học'},
 {q:'Mặt Trời mọc ở hướng nào?',type:'single',a:['Hướng Đông','Hướng Tây','Hướng Nam','Hướng Bắc'],k:0,difficulty:1,subject:'Khoa học',level:'Tiểu học'},
 {q:'Đúng hay Sai: Nước đóng băng ở 0 °C.',type:'boolean',a:['Đúng','Sai'],k:0,difficulty:2,subject:'Khoa học',level:'Tiểu học'}
]};
const stemKey=(stem:string)=>String(stem||'').toLowerCase().replace(/[\s，。？?！!、；;：:（）()"'“”‘’《》<>]/g,'');
let previewReviews:any[]=[
 {id:'review-graded',state:'graded',ts:Date.now()-3600000,gradedAt:Date.now()-3500000,score:85,source:'ai',
  feedback:'Hướng làm đúng, bước cuối nhầm đơn vị từ km sang m.',
  question:{q:'Minh đạp xe mỗi phút đi được 250 m. Hỏi 12 phút Minh đi được mấy ki-lô-mét?',modelAnswer:'250 × 12 = 3000 m = 3 km'},
  input:{text:'250×12=3000 m, tức là 3 m.'},
  result:{correct:true,passed:true}},
 {id:'review-pending',state:'pending',ts:Date.now()-120000,
  question:{q:'Giải phương trình $x^2-5x+6=0$, nêu rõ các bước.',modelAnswer:'$(x-2)(x-3)=0$, suy ra $x=2$ hoặc $x=3$.',rubric:'Phân tích đúng 50 điểm, kết luận đủ nghiệm 50 điểm.'},
  input:{text:'x²-5x+6=0, (x-2)(x-3)=0, x=2 hoặc 3'}}
];
const update={current:'0.6.10',version:'0.6.10',checking:false,checkedAt:Date.now()-300000,hasUpdate:false,autoDownload:true,deviceUpdatePrompt:true,runtime:{version:'1.0.0',code:1,source:'builtin',builtinVersion:'1.0.0',hasUpdate:false,canRollback:false},mirrors:[],log:[],api:''};

function computePreviewStudy(){
 const wrongCount=questions.filter(q=>q.enabled!==false&&q.stats?.lastCorrect===false).length;
 const masteredCount=questions.filter(q=>q.enabled!==false&&Number(q.stats?.correct||0)>0).length;
 return {streakDays:5,todayAnswered:18,todayCorrect:15,dueCount:4,wrongCount,masteredCount,totalQuestions:questions.length};
}

export async function previewApi(path:string,method:string,body:any){
 const route=path.split('?')[0];
 const study=computePreviewStudy();
 const activeChild=children.find(c=>c.active)?.id||'';
 const config=activeConfig(activeChild);
 if(route==='/api/state')return structuredClone({config,learning,study,today:{answered:study.todayAnswered},questions:questions.length,repetition:{studied:8,due:study.dueCount},children,activeChild,speech:{autoRead:!!config.autoRead,readScope:config.readScope||'question'},appUsageToday:Object.fromEntries(Object.keys(config.appDailyLimits||{}).map((k,i)=>[k,(i+1)*360]))});
 if(route==='/api/apps')return{items:[
  {package:'com.android.systemui.screensaver',name:'Trình bảo vệ màn hình'},
  {package:'com.example.onlineclass',name:'Học trực tuyến · Toán'},
  {package:'com.google.android.youtube.tv',name:'YouTube'},
  {package:'com.example.music',name:'Nghe nhạc'},
 ]};
 if(route==='/api/children'){
  if(method==='POST'){const name=String(body.name||'').trim();if(!name||children.some(c=>c.name===name))throw new Error('Tên trống hoặc đã tồn tại');children.push({id:'preview-'+children.length,name,createdAt:Date.now(),active:false});}
  else if(method==='PUT'){children=children.map(c=>c.id===body.id?{...c,name:String(body.name||'').trim()}:c);}
  return structuredClone({items:children,active:children.find(c=>c.active)?.id||''});
 }
 if(route==='/api/children/switch'){children=children.map(c=>({...c,active:c.id===body.id}));return structuredClone({ok:true,items:children,active:body.id});}
 if(route==='/api/children/delete'){children=children.filter(c=>c.id!==body.id);return structuredClone({ok:true,items:children,active:children.find(c=>c.active)?.id||''});}
 if(route==='/api/system-settings')return{ok:true};
 if(route==='/api/reminder'&&method==='POST'){
  const message=String(body?.message||'').trim().slice(0,80);
  if(!message)throw new Error('Vui lòng nhập nội dung nhắc nhở');
  return{ok:true,shownVia:'overlay',message,durationSeconds:Math.min(120,Math.max(5,Number(body?.durationSeconds)||15)),speak:!!body?.speak};
 }
 const dictRes=handlePreviewDictation(route,method,body);if(dictRes)return dictRes;
 if(route==='/api/remote'){
  if(body.action==='credit'){learning.remainingSeconds=Math.max(0,learning.remainingSeconds+body.minutes*60);learning.todayLimitMinutes=(learning.todayLimitMinutes??config.dailyMinutes)+body.minutes;return structuredClone({learning});}
  learning.override=body.action==='cancel'?null:{mode:body.action,untilShutdown:body.untilShutdown===true,remainingSeconds:body.untilShutdown?-1:(body.minutes||30)*60,at:Date.now()};
  return structuredClone({learning});
 }
 if(route==='/api/config'){if(method==='PUT')configsByChild[activeChild]={...config,...body,version:config.version+1};return structuredClone({config:configsByChild[activeChild]});}
 if(route==='/api/questions/generate'){
  const subj=body?.subject||'Toán';
  return {items:[
   {type:'single',q:`[Luyện biến thể] ${body?.topic||subj}: Tính $15 \\times 4 - 12 = ?$`,a:['46','48','52','60'],k:1,difficulty:2,subject:subj,level:body?.level||'Lớp 3',bank:body?.bank||'Bộ đề mặc định',tip:'Tính phép nhân trước: $15 \\times 4 = 60$, sau đó $60 - 12 = 48$.'},
   {type:'boolean',q:`[Ôn tập Đúng/Sai] Trong biểu thức không có dấu ngoặc, ta thực hiện nhân chia trước, cộng trừ sau.`,a:['Đúng','Sai'],k:0,difficulty:1,subject:subj,level:body?.level||'Lớp 3',bank:body?.bank||'Bộ đề mặc định',tip:'Quy tắc thứ tự thực hiện phép tính: nhân chia trước, cộng trừ sau.'}
  ],duplicates:0};
 }
 if(route==='/api/wrong-questions'){
  const query=new URLSearchParams(path.split('?')[1]||'');
  const scope=query.get('scope')==='ever'?'ever':'current';
  const reqSubject=query.get('subject')||'';
  const kw=(query.get('q')||'').trim().toLowerCase();
  const items=questions.filter(q=>q.enabled!==false
   &&(scope==='ever'?(q.stats?.lastCorrect===false||Number(q.stats?.answered||0)>Number(q.stats?.correct||0)):q.stats?.lastCorrect===false)
   &&(!reqSubject||(reqSubject==='__uncategorized__'?(!q.subject||q.subject==='Chưa phân loại'||q.subject==='未分类'):(q.subject||'')===reqSubject))
   &&(!query.get('level')||(q.level||'')===query.get('level'))
   &&(!kw||(q.q+' '+(q.tip||'')+' '+(q.a||[]).join(' ')).toLowerCase().includes(kw)))
   .map((q,idx)=>({id:q.id,q:q.q,type:q.type||'single',subject:q.subject,level:q.level,bank:q.bank||'Bộ đề mặc định',options:q.a,answer:Array.isArray(q.a)?String(q.a[q.k||0]??''):'',explain:q.tip||'',answered:Number(q.stats?.answered||1),correct:Number(q.stats?.correct||0),wrongCount:Math.max(1,Number(q.stats?.answered||1)-Number(q.stats?.correct||0)),lastAt:Date.now()-(idx+1)*3600000,lastCorrect:q.stats?.lastCorrect===true,lastWrongAnswer:Array.isArray(q.a)&&q.a.length>1?`${String.fromCharCode(65+((Number(q.k||0)+1)%q.a.length))}. ${String(q.a[(Number(q.k||0)+1)%q.a.length]??'')}`:''}));
  return structuredClone({items,total:items.length,extraPool:learning.extraPool,extraQueueIds,scope});
 }
 if(route==='/api/wrong-questions/extra-pool'&&method==='POST'){
  const ids:string[]=Array.isArray(body?.ids)?body.ids:[];
  const fresh=ids.filter(id=>!extraQueueIds.includes(id));
  extraQueueIds=[...extraQueueIds,...fresh];
  learning.extraPool+=fresh.length;
  return structuredClone({ok:true,added:fresh.length,extraPool:learning.extraPool,extraQueueIds,learning});
 }
 if(route==='/api/wrong-questions/master'&&method==='POST'){
  const ids=new Set<string>(Array.isArray(body?.ids)?body.ids:[]);
  let updated=0;
  questions=questions.map(q=>{if(!ids.has(q.id))return q;updated++;return {...q,stats:{...q.stats,answered:Number(q.stats?.answered||0)+1,correct:Number(q.stats?.correct||0)+1,lastCorrect:true}};});
  extraQueueIds=extraQueueIds.filter(id=>!ids.has(id));
  return structuredClone({ok:true,updated,study:computePreviewStudy()});
 }
 if(route==='/api/extra-pool/clear'&&method==='POST'){
  const cleared=learning.extraPool;learning.extraPool=0;extraQueueIds=[];
  return structuredClone({ok:true,cleared,learning});
 }
 if(route==='/api/questions'){
  if(method==='POST'){const items=body.items||[body];let added=0;for(const item of items){const index=questions.findIndex(q=>q.id===item.id);if(index>=0){questions[index]={...item};added++;continue;}if(body.skipDuplicates&&questions.some(q=>stemKey(q.q)===stemKey(item.q)))continue;questions.push({...item,id:'preview-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)});added++;}return{ok:true,added,skipped:items.length-added};}
  const query=new URLSearchParams(path.split('?')[1]||'');
  const keyword=(query.get('search')||'').trim().toLowerCase();
  const all=query.get('all')==='1'||query.get('enabledOnly')==='false';
  const mastered=query.get('answerStatus')==='mastered';
  const wrong=!mastered&&query.get('wrong')==='1';
  const childQuestions=activeChild===''?questions:questions.map(q=>({...q,stats:undefined}));
  let list=childQuestions.filter(q=>(all||q.enabled!==false)
   &&(!keyword||(q.q+' '+q.tip+' '+(q.a||[]).join(' ')+' '+(q.subject||'')+' '+(q.level||'')).toLowerCase().includes(keyword))
   &&(!query.get('bank')||(q.bank||'Bộ đề mặc định')===query.get('bank'))
   &&(!query.get('type')||(q.type||'single')===query.get('type'))
   &&(!query.get('subject')||(q.subject||'')===query.get('subject'))
   &&(!query.get('level')||(q.level||'')===query.get('level'))
   &&(!query.get('difficulty')||String(q.difficulty||2)===query.get('difficulty'))
   &&(!wrong||q.stats?.lastCorrect===false)
   &&(!mastered||(q.stats?.answered>0&&q.stats?.lastCorrect===true)));
  const sort=query.get('sort')||'random';
  if(sort==='diff')list=[...list].sort((a:any,b:any)=>(b.difficulty||2)-(a.difficulty||2));
  else if(sort==='type')list=[...list].sort((a:any,b:any)=>String(a.type).localeCompare(String(b.type))||(b.difficulty||2)-(a.difficulty||2));
  const offset=Number(query.get('offset')||0),limit=Number(query.get('limit')||500);
  return structuredClone({items:list.slice(offset,offset+limit),total:list.length,offset,limit,activeChild});
 }
 if(route==='/api/questions/meta'){
  const childQuestions=activeChild===''?questions:questions.map(q=>({...q,stats:undefined}));
  const banks=[...new Set(childQuestions.map((q:any)=>q.bank||'Bộ đề mặc định'))].sort();
  const subjects=[...new Set(childQuestions.map((q:any)=>q.subject).filter(Boolean))].sort();
  const levels=[...new Set(childQuestions.map((q:any)=>q.level).filter(Boolean))].sort();
  const bankStats:Record<string,{total:number;enabled:number;wrong:number}>={};
  for(const q of childQuestions){
   const b=q.bank||'Bộ đề mặc định',s=bankStats[b]||(bankStats[b]={total:0,enabled:0,wrong:0});
   s.total++;if(q.enabled!==false)s.enabled++;if(q.stats?.lastCorrect===false)s.wrong++;
  }
  const rawBanks:string[]=Array.isArray(config.quizBanks)?config.quizBanks:[];
  const effBanks=rawBanks.some(b=>banks.includes(b))?rawBanks:[];
  const gs=config.gradeSubjects&&typeof config.gradeSubjects==='object'?config.gradeSubjects:{};
  const gsKeys=Object.keys(gs),cfgSub:string[]=Array.isArray(config.quizSubjects)?config.quizSubjects:[],cfgLvl:string[]=Array.isArray(config.quizLevels)?config.quizLevels:[];
  const activeScopeCount=childQuestions.filter((q:any)=>{
   if(q.enabled===false)return false;
   if(effBanks.length&&!effBanks.includes(q.bank||'Bộ đề mặc định'))return false;
   if(gsKeys.length){const a=gs[q.level||''];return Array.isArray(a)&&(a.length===0||a.includes(q.subject||''));}
   return (!cfgSub.length||cfgSub.includes(q.subject||''))&&(!cfgLvl.length||cfgLvl.includes(q.level||''));
  }).length;
  return {banks,subjects,levels,total:childQuestions.length,enabled:childQuestions.filter((q:any)=>q.enabled!==false).length,paused:childQuestions.filter((q:any)=>q.enabled===false).length,wrong:childQuestions.filter((q:any)=>q.stats?.lastCorrect===false).length,bankStats,activeScopeCount};
 }
 if(route==='/api/analytics'){
  const daily=Array.from({length:14},(_,i)=>{
   const d=new Date();d.setDate(d.getDate()-(13-i));
   const answered=10+(i%5)*4;
   const acc=i<7?74+(i%3)*4:84+(i%3)*4;
   return {label:d.toLocaleDateString('vi-VN',{day:'numeric',month:'numeric'}),answered,correct:Math.round(answered*acc/100),accuracy:acc,watch:18+(i%4)*6};
  });
  const forecast=Array.from({length:7},(_,i)=>{
   const d=new Date();d.setDate(d.getDate()+i);
   return {dayOffset:i,label:i===0?'Hôm nay':i===1?'Ngày mai':d.toLocaleDateString('vi-VN',{day:'numeric',month:'numeric'}),dueCount:[4,6,3,5,2,4,1][i]};
  });
  return {
   overview:{totalAnswered:186,accuracyPercent:84,recent7dAccuracy:88,prev7dAccuracy:79,streakDays:study.streakDays,dueNow:study.dueCount,wrongCount:study.wrongCount,masteredQuestions:study.masteredCount},
   maturity:{unseen:2,learning:3,young:4,mature:3},
   daily,
   bySubject:[
    {subject:'Toán',total:6,answered:82,accuracy:76,mastered:4,wrong:2},
    {subject:'Tiếng Việt',total:3,answered:54,accuracy:91,mastered:3,wrong:0},
    {subject:'Tiếng Anh',total:3,answered:50,accuracy:86,mastered:2,wrong:1},
   ],
   byBank:[{bank:'Bộ đề mặc định',total:questions.length,covered:study.masteredCount,accuracy:84}],
   hardQuestions:questions.filter(q=>q.stats?.lastCorrect===false).map((q,idx)=>({...q,wrongTimes:3-idx,answered:4,correct:1,tip:q.tip||'Đọc kỹ đề bài và kiểm tra lại phép tính có nhớ.'})),
   forecast,
  };
 }
 if(route==='/api/backup'){
  const query=new URLSearchParams(path.split('?')[1]||'');
  const withQ=query.get('includeQuestions')!=='0';
  return structuredClone({format:'studyontv-backup',version:1,exportedAt:Date.now(),config,children,questions:withQ?questions:[]});
 }
 if(route==='/api/backup/restore'){
  const src=body?.backup||body||{};
  if(Array.isArray(src.children)&&src.children.length)children=src.children;
  if(Array.isArray(src.questions)&&src.questions.length){
   questions=body?.mode==='merge'?[...questions,...src.questions.filter((nq:any)=>!questions.some(oq=>oq.id===nq.id))]:src.questions;
  }
  return {ok:true,children:children.length,questions:questions.length};
 }
 if(route==='/api/password')return {ok:true,token:'preview-session-'+Date.now()};
 if(route==='/api/banks/market')return structuredClone({sources:bankSources,banks:bankSources.length>1?marketBanks.concat({...marketBanks[1],name:'Đề phụ huynh tự soạn (20 câu)',url:'https://example.com/banks/parent.json',source:'Phụ huynh chia sẻ'}):marketBanks.filter(b=>b.source==='Kho đề chính thức'),failed:[]});
 if(route==='/api/banks/sources'){
  if(method==='POST'){const url=String(body.url||'').trim();if(!/^https?:\/\//.test(url))throw new Error('Vui lòng nhập địa chỉ http(s)');if(bankSources.some(s=>s.url===url))throw new Error('Địa chỉ này đã được thêm');bankSources.push({name:String(body.name||'').trim()||'Nguồn đề tùy chỉnh',url,official:false});}
  else if(method==='DELETE')bankSources=bankSources.filter(s=>s.official||s.url!==body.url);
  return structuredClone({sources:bankSources});
 }
 if(route==='/api/banks/fetch')return{ok:true,data:structuredClone(previewFetchedBank)};
 if(route==='/api/speech/probe')return{ok:true,engine:'com.google.android.tts',language:'vi-VN',langStatus:0,hint:'Giọng đọc cục bộ sẵn sàng (com.google.android.tts)'};
 if(route==='/api/speech/engines')return{defaultEngine:'com.google.android.tts',engines:[{name:'com.google.android.tts',label:'Google Chuyển văn bản thành giọng nói',default:true}]};
 if(route==='/api/speech/install-voice')return{ok:true};
 if(route==='/api/speech/test')return{ok:true,mode:'system',reason:'ok',language:'vi-VN'};
 if(route==='/api/speech'){if(method==='PUT'){const {autoRead,readScope,...shared}=body||{};if('autoRead' in (body||{}))configsByChild[activeChild].autoRead=!!autoRead;if(readScope)configsByChild[activeChild].readScope=readScope;speech={...speech,...shared,azureKeySet:body.clearKeys?false:!!body.azureKey||speech.azureKeySet,aliyunSecretSet:body.clearKeys?false:!!body.aliyunSecret||speech.aliyunSecretSet};delete speech.azureKey;delete speech.aliyunSecret;}return structuredClone({...speech,autoRead:!!configsByChild[activeChild].autoRead,readScope:configsByChild[activeChild].readScope||'question'});}
 if(route==='/api/bank-automation'){if(method==='PUT')automation={...automation,...body};return structuredClone(automation);}
 if(route==='/api/bank-automation/sync'){automation.status={at:Date.now(),ok:true,sources:[]};return structuredClone(automation);}
 if(route==='/api/questions/clear'){const deleted=questions.length;questions=[];return{deleted};}
 if(route==='/api/questions/bank'&&method==='DELETE'){const before=questions.length;questions=questions.filter(q=>(q.bank||'Bộ đề mặc định')!==body.bank);return{deleted:before-questions.length};}
 if(route==='/api/questions/pause'){questions=questions.map(q=>body.ids.includes(q.id)?{...q,enabled:body.enabled}:q);return{updated:body.ids.length};}
 if(route==='/api/questions/delete'){const count=questions.length;questions=questions.filter(q=>!body.ids.includes(q.id));return{deleted:count-questions.length};}
 if(route.startsWith('/api/questions/')&&method==='DELETE'){questions=questions.filter(q=>q.id!==decodeURIComponent(route.split('/').pop()!));return{ok:true};}
 if(route==='/api/device'){if(method==='PUT')device={...device,...body};return structuredClone(device);}
 if(route==='/api/device/launcher'){device.launcherHidden=!!body.hidden;return{ok:true,launcherHidden:device.launcherHidden};}
 if(route==='/api/device/desktop'){device.desktop={...device.desktop,enabled:!!body.enabled,isDefault:!!body.enabled&&device.desktop.isDefault};return structuredClone(device.desktop);}
 if(route==='/api/device/desktop/choose'){if(device.desktop.enabled)device.desktop.isDefault=true;return structuredClone(device.desktop);}
 if(route==='/api/device/crash'){
  const next={...device.crashUpload};
  if('consent' in body)next.consent=!!body.consent;
  if('endpoint' in body)next.endpoint=String(body.endpoint||'');
  if(body.token)next.hasToken=true;
  device.crashUpload=next;
  return{ok:true,crashUpload:structuredClone(next)};
 }
 if(route==='/api/grading'){if(method==='PUT')grading={...grading,...body};return structuredClone(grading);}
 if(route==='/api/grading/test')return{ok:true,message:'Mô hình AI phản hồi bình thường',ms:420};
 if(route==='/api/reviews'){
  const query=new URLSearchParams(path.split('?')[1]||'');
  const state=query.get('state')||'pending';
  const items=(state==='all'?previewReviews:previewReviews.filter(r=>r.state===state)).map(r=>structuredClone(r));
  if(query.get('view')==='summary')for(const r of items){if(r.input?.drawing){r.input.hasDrawing=true;delete r.input.drawing;}}
  return{items};
 }
 if(route.startsWith('/api/reviews/')&&method==='GET')return structuredClone(previewReviews.find(r=>r.id===route.split('/').pop())||{});
 if(route==='/api/coverage'){
  const covered=questions.filter(q=>Number(q.stats?.correct||0)>0).length;
  const pending=questions.filter(q=>Number(q.stats?.correct||0)===0);
  const percent=questions.length?Math.round(covered*100/questions.length):0;
  return{total:questions.length,covered,percent,pending:pending.length,untouched:pending.filter(q=>Number(q.stats?.presented||0)===0).length,
   banks:[{name:'Bộ đề mặc định',total:questions.length,covered,percent}],
   items:pending.slice(0,20).map(q=>({id:q.id,q:q.q,bank:q.bank||'Bộ đề mặc định',subject:q.subject,level:q.level,presented:Number(q.stats?.presented||0),answered:Number(q.stats?.answered||0)}))};
 }
 if(route==='/api/history')return{items:Array.from({length:7},(_,i)=>{const day=new Date();day.setDate(day.getDate()-i);return{label:day.toLocaleDateString('vi-VN',{day:'numeric',month:'numeric'}),watch:[18,32,25,40,16,35,28][i],answered:15+i*2,accuracy:80+i,rounds:2};})};
 if(route==='/api/events')return{items:[{type:'quiz_pass',ts:Date.now()-600000,payload:{minutes:10}},{type:'answer',ts:Date.now()-700000,payload:{correct:true}}]};
 if(route==='/api/update'||route==='/api/update/check')return structuredClone(update);
 if(route==='/api/update/install-adb')return{ok:true,output:'Success',path:'/data/local/tmp/studyontv-update.apk'};
 if(route==='/api/tv-remote/status'||route==='/api/tv-remote/connect')return{connected:true,state:'connected',port:5555,message:'',foregroundApp:'com.studyontv.tv',screenWidth:1920,screenHeight:1080,volume:8,maxVolume:15};
 if(route==='/api/tv-remote/shell'){const cmd=String(body?.command||'').trim();if(!cmd)throw new Error('Vui lòng nhập lệnh cần chạy');return{ok:true,output:`$ ${cmd}\npackage:com.studyontv.tv`};}
 if(route==='/api/runtime'||route==='/api/runtime/check'||route==='/api/runtime/update'||route==='/api/runtime/rollback')return structuredClone(update.runtime);
 if(route==='/api/integration'){if(method==='PUT')integration={...integration,...body};return structuredClone(integration);}
 if(route==='/api/remote-relay'){if(method==='PUT'){const en='enabled' in body?!!body.enabled:remoteRelay.enabled;const url=body?.relayUrl?String(body.relayUrl).trim():remoteRelay.relayUrl;const code=en?(body?.resetKey||!remoteRelay.pairCode?'sotv1:PREVIEW_REMOTE_KEY_'+Date.now().toString(36):remoteRelay.pairCode):'';remoteRelay={...remoteRelay,enabled:en,relayUrl:url,pairCode:code,status:en?'connected':'disabled',connectedAt:en?Date.now():0};}return structuredClone(remoteRelay);}
 if(route==='/api/daily-report'){
  if(method==='PUT'){
   const nextUrl=(body?.url||'').trim();
   const hasUrl=body?.clearUrl&&!nextUrl?false:(!!nextUrl||dailyReport.hasUrl);
   dailyReport={...dailyReport,enabled:!!body?.enabled,channel:body?.channel||'auto',hour:body?.hour??21,minute:body?.minute??0,skipIfIdle:!!body?.skipIfIdle,hasUrl,urlHint:hasUrl?(nextUrl?'https://example.com/••••':dailyReport.urlHint):'',hasSecret:body?.clearSecret&&!body?.secret?false:(!!body?.secret||dailyReport.hasSecret)};
  }
  return structuredClone(dailyReport);
 }
 if(route==='/api/daily-report/test')return{ok:true,channel:'wecom',message:'Đã gửi báo cáo học tập hôm nay (Xem trước)',preview:'[Báo cáo học tập] Hôm nay · TV Phòng khách\n[Bé 1]\n· Làm bài: 12 câu (đúng 83%, đạt 2 lượt)\n· Thời gian xem: 18 phút / giới hạn 40 phút\n· Câu sai cần ôn: 3 câu · Cần ôn tập: 4 câu · Chuỗi ngày học: 3 ngày'};
 if(route==='/api/logs')return{lines:[]};
 if(route==='/api/peers'){
  return {
   self:{id:'preview-self',name:device.name,ip:'192.168.1.10',port:8099,host:'192.168.1.10:8099',version:device.version,isTv:device.flavor==='tv',questions:questions.length},
   peers:[
    {id:'preview-peer-1',name:'TV Phòng ngủ',ip:'192.168.1.20',port:8099,host:'192.168.1.20:8099',version:'0.5.7',isTv:true,questions:48,lastSeenAt:Date.now()-2000,online:true},
    {id:'preview-peer-2',name:'Máy tính bảng Phòng học',ip:'192.168.1.35',port:8099,host:'192.168.1.35:8099',version:'0.5.7',isTv:false,questions:32,lastSeenAt:Date.now()-5000,online:true},
   ],
  };
 }
 if(route==='/api/peers/probe'){
  const h=String(body?.host||'').trim();
  if(!h)throw new Error('Vui lòng nhập địa chỉ thiết bị LAN hợp lệ');
  return {ok:true,peer:{id:'preview-probe-'+h,name:`Thiết bị ${h.split(':')[0]}`,host:h,version:'0.5.7',isTv:true,questions:24,online:true}};
 }
 if(route==='/api/peers/sync'){
  const targets=Array.isArray(body?.targets)?body.targets:[];
  const scopes=Array.isArray(body?.scopes)?body.scopes:[];
  return {
   ok:true,
   results:targets.map((t:any)=>({host:t.host,name:t.host==='192.168.1.20:8099'?'TV Phòng ngủ':t.host==='192.168.1.35:8099'?'Máy tính bảng Phòng học':t.host,ok:true,message:`Đã đồng bộ ${scopes.join(', ')} (Mô phỏng xem trước)`})),
  };
 }
 if(route==='/api/holidays')return{year:new Date().getFullYear(),count:0};
 if(route==='/api/logout')return{ok:true};
 throw new Error('Chế độ xem trước chưa hỗ trợ thao tác này');
}
