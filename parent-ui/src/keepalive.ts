export type CheckLevel='ok'|'warn'|'unknown';

export interface KeepAliveCheck{
 id:string;
 title:string;
 level:CheckLevel;
 detail:string;
}

export interface KeepAliveSummary{
 level:CheckLevel;
 text:string;
 problems:number;
 pending:number;
}

export interface DebugStatus{
 usb:boolean;
 developer:boolean;
}

const VIA:Record<string,string>={boot:'Tự khởi chạy khi bật máy',accessibility:'Dịch vụ Trợ năng',job:'Lịch hệ thống',update:'Cập nhật ứng dụng',app:'Mở ứng dụng thủ công'};

function item(id:string,title:string,level:CheckLevel,detail:string):KeepAliveCheck{return{id,title,level,detail};}

function startedText(a:any):string{
 const via=VIA[a?.via]||a?.via||'';
 const seconds=Number(a?.startedAfterSeconds);
 const when=Number.isFinite(seconds)&&seconds>=0?(seconds<60?`${seconds} giây`:`${Math.round(seconds/60)} phút`):'';
 if(when)return `Khởi chạy sau khi bật máy ${when}${via?` (${via})`:''}`;
 return via?`Lần này khởi chạy qua ${via}`:'Đã khởi chạy sau khi bật máy';
}

export function keepAliveChecks(device:any):KeepAliveCheck[]{
 if(!device)return[];
 const monitor=device.monitor||{},keepalive=device.keepalive||{},autostart=device.autostart||{};
 const tv=device.flavor==='tv';
 const checks:KeepAliveCheck[]=[];

 const lastTick=Number(monitor.lastTickSeconds);
 if(!monitor.service){
  checks.push(item('service','Dịch vụ quản lý','warn','Dịch vụ chưa chạy. Hãy mở lại ứng dụng; nếu thường xuyên bị tắt, hãy làm theo hướng dẫn theo hãng bên dưới để cho phép Tự khởi chạy và Chạy nền.'));
 }else if(Number.isFinite(lastTick)&&lastTick>10){
  checks.push(item('service','Dịch vụ quản lý','warn',`Dịch vụ đang chạy nhưng nhịp kiểm tra đã dừng ${lastTick} giây, có thể đã bị hệ thống đóng băng. Hãy mở lại ứng dụng hoặc khởi động lại thiết bị.`));
 }else{
  checks.push(item('service','Dịch vụ quản lý','ok',Number.isFinite(lastTick)&&lastTick>=0?`Đang chạy, vừa kiểm tra cách đây ${lastTick} giây`:'Đang chạy'));
 }

 checks.push(item('overlay','Hiển thị trên ứng dụng khác',monitor.overlay?'ok':'warn',
  monitor.overlay?'Có thể hiện màn hình nhắc học bài':'Chưa có quyền hiển thị đè, khi hết giờ có thể không bật được trang học tập'));

 if(monitor.usage){
  checks.push(item('usage','Quyền truy cập sử dụng','ok','Có thể thống kê thời gian sử dụng các ứng dụng khác'));
 }else if(monitor.accessibility){
  checks.push(item('usage','Quyền truy cập sử dụng','ok','Chưa bật Quyền truy cập sử dụng, đang dùng Dịch vụ Trợ năng thay thế'));
 }else{
  checks.push(item('usage','Quyền truy cập sử dụng','warn','Chưa có Quyền truy cập sử dụng hoặc Trợ năng, không thể đo chính xác thời gian xem các ứng dụng khác'));
 }

 if(monitor.accessibility){
  checks.push(item('accessibility','Dịch vụ Trợ năng','ok','Đã kết nối, phản hồi kịp thời khi chuyển ứng dụng'));
 }else if(monitor.accessibilityEnabled){
  checks.push(item('accessibility','Dịch vụ Trợ năng','unknown','Đã bật trong hệ thống, đang chờ dịch vụ kết nối'));
 }else if(tv){
  checks.push(item('accessibility','Dịch vụ Trợ năng','unknown','Chưa bật. Nhiều TV không có mục Trợ năng; Hiển thị trên ứng dụng khác + Quyền truy cập sử dụng đã đủ tính giờ. Nếu cần tự khôi phục khi hệ thống tắt, xem mục «Tự phục hồi Trợ năng» bên dưới'));
 }else{
  checks.push(item('accessibility','Dịch vụ Trợ năng','warn','Chưa bật. Đây là cách gọi trang học tập từ nền ổn định nhất, khuyên bật trong Cài đặt hệ thống'));
 }

 if(tv&&!monitor.accessibility){
  const selfHeal=!!keepalive.writeSecureSettings;
  const denied=!!keepalive.writeSecureSettingsDenied;
  if(selfHeal&&denied){
   checks.push(item('guard','Tự phục hồi Trợ năng','warn',
    'Đã cấp quyền nhưng firmware của thiết bị vẫn từ chối ghi cài đặt bảo mật, không thể tự khôi phục Trợ năng. Hãy dùng watchdog bên ngoài hoặc bật lại thủ công'));
  }else{
   checks.push(item('guard','Tự phục hồi Trợ năng',selfHeal?'ok':'unknown',
    selfHeal
     ?'Đã cấp quyền: sẽ tự bật lại Trợ năng sau vài giây nếu hệ thống tắt'
     :'Chưa cấp quyền: không thể tự bật lại nếu hệ thống tắt Trợ năng. Bật «Gỡ lỗi qua mạng» trên TV rồi chạy adb shell pm grant com.studyontv.tv android.permission.WRITE_SECURE_SETTINGS'));
  }
 }

 if(monitor.notificationListener){
  checks.push(item('listener','Khôi phục qua thông báo','ok',
   monitor.notificationListenerConnected?'Đã kết nối, tự gọi lại dịch vụ quản lý nếu bị hệ thống tắt buộc':'Đã cấp quyền, đang chờ hệ thống kết nối'));
 }else{
  checks.push(item('listener','Khôi phục qua thông báo','unknown',
   'Chưa bật (tùy chọn). Giúp khôi phục sau khi bị hệ thống tắt buộc, tuyệt đối không đọc nội dung thông báo; trên TV có thể bật qua ADB'));
 }

 if(keepalive.ignoringBattery){
  checks.push(item('battery','Tối ưu hóa pin','ok','Đã bỏ qua tối ưu hóa pin, ít bị hệ thống đóng ngầm'));
 }else if(tv){
  checks.push(item('battery','Tối ưu hóa pin','unknown','TV thường không có mục tối ưu hóa pin; nếu hệ thống có, hãy đặt thành Không giới hạn'));
 }else if(monitor.service&&monitor.accessibility&&autostart.ok){
  checks.push(item('battery','Tối ưu hóa pin','unknown','Hệ thống chưa đánh dấu bỏ qua tối ưu hóa pin, nhưng dịch vụ quản lý, Trợ năng và tự khởi chạy đều bình thường. Với máy Xiaomi/MIUI có thể đặt «Tiết kiệm pin → Không giới hạn» nếu có'));
 }else{
  checks.push(item('battery','Tối ưu hóa pin','warn','Vẫn bị giới hạn bởi tối ưu hóa pin, để lâu có thể bị hệ thống đóng ngầm'));
 }

 if(!tv&&Number(keepalive.sdk)>=33){
  checks.push(item('notifications','Thông báo',keepalive.notifications?'ok':'warn',
   keepalive.notifications?'Có thể hiển thị thông báo thường trực «Đang bảo vệ thời gian xem»':'Thông báo đang tắt, phụ huynh sẽ khó biết khi dịch vụ nền gặp sự cố'));
 }

 if(!autostart.known){
  checks.push(item('autostart','Tự khởi chạy khi bật máy','unknown','Thiết bị này không cung cấp số lần khởi động để tự kiểm tra; khuyên bật Dịch vụ Trợ năng'));
 }else if(autostart.pending){
  checks.push(item('autostart','Tự khởi chạy khi bật máy','unknown','Vừa cài đặt hoặc cập nhật, hãy khởi động lại thiết bị một lần để kiểm tra'));
 }else if(autostart.ok){
  checks.push(item('autostart','Tự khởi chạy khi bật máy','ok',startedText(autostart)+(autostart.bootBroadcast?', đã nhận tín hiệu khởi động':'')));
 }else{
  checks.push(item('autostart','Tự khởi chạy khi bật máy','warn',`${startedText(autostart)}. Hệ thống có thể đã chặn tự khởi chạy, hãy làm theo hướng dẫn theo hãng bên dưới.`));
 }

 return checks;
}

export function keepAliveSummary(device:any):KeepAliveSummary{
 if(!device)return{level:'unknown',text:'Đang đọc trạng thái thiết bị',problems:0,pending:0};
 const checks=keepAliveChecks(device);
 const problems=checks.filter(c=>c.level==='warn').length;
 const pending=checks.filter(c=>c.level==='unknown').length;
 if(problems>0)return{level:'warn',text:`${problems} mục cần xử lý`,problems,pending};
 if(pending>0)return{level:'unknown',text:`Cơ bản ổn định, ${pending} mục chờ xác nhận`,problems,pending};
 return{level:'ok',text:'Tất cả bình thường',problems:0,pending:0};
}

export function brandTip(device:any):string{
 if(device?.keepalive?.brandTip)return device.keepalive.brandTip;
 return device?.flavor==='tv'
  ?'Vào «Cài đặt → Quản lý ứng dụng» trên TV, tìm StudyOnTV, bật Tự khởi chạy và cho phép Chạy nền. Tên mục có thể khác nhau tùy hãng TV.'
  :'Vào «Cài đặt → Quản lý ứng dụng» trên điện thoại, tìm StudyOnTV, bật Tự khởi chạy, cho phép hoạt động nền và đặt pin ở mức «Không giới hạn».';
}

export function debugStatus(device:any):DebugStatus{
 const keepalive=device?.keepalive||{};
 return{usb:!!keepalive.usbDebugging,developer:!!keepalive.developerOptions};
}

export function debugText(device:any):string{
 const status=debugStatus(device);
 return `- Tùy chọn nhà phát triển: ${status.developer?'Đã bật':'Chưa bật'}\n- Gỡ lỗi USB: ${status.usb?'Đã bật':'Chưa bật'}`;
}
