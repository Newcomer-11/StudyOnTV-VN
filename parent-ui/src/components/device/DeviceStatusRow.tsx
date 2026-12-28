import { t } from '@/i18n';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api';
import { ListRow } from '@/components/ui/list';

const KNOWN_APP_NAMES: Record<string, string> = {
  'com.ktcp.video': 'Tencent Video',
  'com.tencent.qqlivetv': 'Tencent Video',
  'com.tencent.qqlive': 'Tencent Video',
  'com.gitvdemo.video': 'iQIYI',
  'com.qiyi.video': 'iQIYI',
  'com.cibn.tv': 'Youku',
  'com.youku.phone': 'Youku',
  'com.hunantv.license': 'MangoTV',
  'com.hunantv.imgo.activity': 'MangoTV',
  'com.xiaodianshi.tv.yst': 'Bilibili',
  'tv.danmaku.bili': 'Bilibili',
  'com.ss.android.ugc.aweme': 'Douyin',
  'com.smile.gifmaker': 'Kuaishou',
  'com.xingin.xhs': 'Xiaohongshu',
  'com.google.android.youtube.tv': 'YouTube',
  'com.google.android.youtube': 'YouTube',
  'com.google.android.youtube.tvkids': 'YouTube Kids',
  'com.google.android.apps.youtube.kids': 'YouTube Kids',
  'com.netflix.ninja': 'Netflix',
  'com.netflix.mediaclient': 'Netflix',
  'com.zhiliaoapp.musically': 'TikTok',
  'com.ss.android.ugc.trill': 'TikTok',
  'com.fptplay.activity': 'FPT Play',
  'com.vieon.tv': 'VieON',
};

function resolveForegroundAppName(
  pkgRaw: unknown,
  apps: Array<{ package?: string; name?: string }> | undefined,
  homePackage?: string,
  homeLabel?: string,
): string {
  const pkg = String(pkgRaw || '').trim();
  if (!pkg || pkg.startsWith('com.studyontv.')) return '';
  if (homePackage && pkg === homePackage) return homeLabel?.trim() || t('v4.todayDeviceAppHome');
  const matched = apps?.find(a => a.package === pkg)?.name?.trim();
  if (matched) return matched;
  if (KNOWN_APP_NAMES[pkg]) return KNOWN_APP_NAMES[pkg];
  const lower = pkg.toLowerCase();
  if (lower === 'com.android.settings' || lower.endsWith('.tv.settings') || lower.endsWith('.settings')) {
    return t('v4.todayDeviceAppSettings');
  }
  if (
    lower.includes('launcher') ||
    lower.includes('tvhome') ||
    lower.endsWith('.home') ||
    lower.endsWith('.desktop')
  ) {
    return t('v4.todayDeviceAppHome');
  }
  return pkg;
}

export default function DeviceStatusRow({
  sessionId,
  device,
}: {
  sessionId: number;
  device?: any;
}) {
  const monitor = device?.monitor;
  const fgPkgRaw = String(monitor?.foregroundPackage || '').trim();
  const appsQuery = useQuery<{ items?: Array<{ package?: string; name?: string }> }>({
    queryKey: ['apps', sessionId],
    queryFn: () => api('/api/apps'),
    enabled: Boolean(fgPkgRaw) && !fgPkgRaw.startsWith('com.studyontv.'),
    staleTime: 5 * 60_000,
  });

  const deviceServiceOff = monitor?.service === false;
  const fgAppName = resolveForegroundAppName(
    monitor?.foregroundPackage,
    appsQuery.data?.items,
    device?.desktop?.homePackage,
    device?.desktop?.homeLabel,
  );
  const statusText = deviceServiceOff
    ? t('v4.todayDeviceStatusServiceOff')
    : monitor?.screenOn === false
      ? t('v4.todayDeviceStatusScreenOff')
      : monitor?.gateVisible || monitor?.gate || monitor?.ownActivityForeground
        ? t('v4.todayDeviceStatusStudying')
        : monitor?.screenOn === true
          ? fgAppName
            ? t('v4.todayDeviceStatusUsingApp', { p1: fgAppName })
            : t('v4.todayDeviceStatusScreenOn')
          : fgAppName
            ? t('v4.todayDeviceStatusUsingApp', { p1: fgAppName })
            : t('v4.todayDeviceStatusOnline');
  const statusDot = deviceServiceOff
    ? 'bg-status-warning'
    : monitor?.screenOn === false
      ? 'bg-muted-foreground/50'
      : monitor?.gateVisible || monitor?.gate || monitor?.ownActivityForeground
        ? 'bg-primary'
        : 'bg-status-success';

  return (
    <ListRow
      onClick={() => (location.hash = deviceServiceOff ? '/settings/keepalive' : '/settings/device')}
      title={<span className="font-semibold">{device?.name || t('nav.t020')}</span>}
      hint={
        <span className="flex items-center gap-1.5">
          <span className={`size-2 shrink-0 rounded-full ${statusDot}`} />
          <span className="min-w-0 truncate">{statusText}</span>
        </span>
      }
    />
  );
}
