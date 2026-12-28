import { t } from '@/i18n';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Star } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListGroup, ListRow } from '@/components/ui/list';

type StarEntry = {
  id: string;
  kind: 'credit' | 'expense' | 'exchange';
  stars: number;
  title: string;
  note?: string;
  minutes?: number;
  status: string;
  createdAt: number;
};

type QuickProject = {
  id: string;
  name: string;
  defaultStars: number;
  direction: 'income' | 'expense';
};

type StarsResponse = {
  balance: number;
  starRewardEnabled: boolean;
  minutesPerStar: number;
  dailyRemainingMinutes: number;
  dailyLimitEnabled: boolean;
  entries: StarEntry[];
  quickProjects: QuickProject[];
};

function makeRequestId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

export default function StarWalletCard({ sessionId, className }: { sessionId: number; className?: string }) {
  const client = useQueryClient();
  const query = useQuery<StarsResponse>({
    queryKey: ['stars', sessionId],
    queryFn: () => api('/api/stars'),
  });
  const [mode, setMode] = useState<'none' | 'credit' | 'expense'>('none');
  const [title, setTitle] = useState('');
  const [stars, setStars] = useState('2');
  const [note, setNote] = useState('');
  const [savePreset, setSavePreset] = useState(false);

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['stars', sessionId] });
    void client.invalidateQueries({ queryKey: ['state', sessionId] });
  };

  const credit = useMutation({
    mutationFn: (body: any) => api('/api/stars/credit', 'POST', { ...body, requestId: makeRequestId('sc') }),
    onSuccess: () => { toast.success(t('stars.creditOk')); setMode('none'); setTitle(''); setNote(''); refresh(); },
    onError: (e: any) => toast.error(e?.message || t('common.t008')),
  });

  const expense = useMutation({
    mutationFn: (body: any) => api('/api/stars/expense', 'POST', { ...body, requestId: makeRequestId('se') }),
    onSuccess: () => { toast.success(t('stars.expenseOk')); setMode('none'); setTitle(''); setNote(''); refresh(); },
    onError: (e: any) => toast.error(e?.message || t('common.t008')),
  });

  const exchange = useMutation({
    mutationFn: (count: number) => api('/api/stars/exchange', 'POST', { stars: count, requestId: makeRequestId('sx') }),
    onSuccess: (res: any) => {
      toast.success(t('stars.exchangeOk', { p1: res.stars, p2: res.grantedMinutes }));
      refresh();
    },
    onError: (e: any) => toast.error(e?.message || t('common.t008')),
  });

  const voidRow = useMutation({
    mutationFn: (entryId: string) => api('/api/stars/void', 'POST', { entryId }),
    onSuccess: () => { toast.success(t('stars.voidOk')); refresh(); },
    onError: (e: any) => toast.error(e?.message || t('common.t008')),
  });

  const data = query.data;
  if (!data) return null;

  const busy = credit.isPending || expense.isPending || exchange.isPending || voidRow.isPending;
  const recent = [...(data.entries || [])].reverse().slice(0, 6);
  const canExchangeOne = data.balance >= 1 && (!data.dailyLimitEnabled || data.dailyRemainingMinutes >= data.minutesPerStar);

  const submitForm = () => {
    const num = Math.max(1, Math.min(999, parseInt(stars, 10) || 1));
    const cleanTitle = title.trim();
    if (!cleanTitle) { toast.error(t('stars.titleRequired')); return; }
    const payload = { stars: num, title: cleanTitle, note: note.trim(), saveQuickProject: savePreset };
    if (mode === 'credit') credit.mutate(payload);
    else if (mode === 'expense') expense.mutate(payload);
  };

  return (
    <ListGroup id="setting-star-wallet" title={t('stars.cardTitle')} className={className}>
      <ListRow
        title={
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Star className="size-4 text-status-warning" />
            {t('stars.balanceValue', { p1: data.balance })}
          </span>
        }
        hint={t('stars.rateDesc', { p1: data.minutesPerStar })}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => { setMode(mode === 'credit' ? 'none' : 'credit'); setStars('2'); }}>
            + {t('stars.awardBtn')}
          </Button>
          <Button size="sm" variant="ghost" disabled={busy || data.balance <= 0} onClick={() => { setMode(mode === 'expense' ? 'none' : 'expense'); setStars('5'); }}>
            - {t('stars.redeemGiftBtn')}
          </Button>
          {canExchangeOne && (
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => exchange.mutate(1)}>
              {t('stars.exchangeOneBtn', { p1: data.minutesPerStar })}
            </Button>
          )}
        </div>
      </ListRow>

      {mode !== 'none' && (
        <div className="space-y-2.5 py-3">
          <div className="flex flex-wrap gap-1.5">
            {(data.quickProjects || [])
              .filter(p => (mode === 'credit' ? p.direction === 'income' : p.direction === 'expense'))
              .map(p => (
                <Button
                  key={p.id}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => { setTitle(p.name); setStars(String(p.defaultStars)); }}
                >
                  {p.name} ({mode === 'credit' ? '+' : '-'}{p.defaultStars}★)
                </Button>
              ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <Input className="sm:col-span-2" placeholder={t('stars.titlePlaceholder')} value={title} onChange={e => setTitle(e.target.value)} maxLength={60} />
            <Input type="number" min={1} max={999} value={stars} onChange={e => setStars(e.target.value)} aria-label={t('stars.countLabel')} />
          </div>
          <Input placeholder={t('stars.notePlaceholder')} value={note} onChange={e => setNote(e.target.value)} maxLength={200} />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={savePreset} onChange={e => setSavePreset(e.target.checked)} />
              {t('stars.savePresetLabel')}
            </label>
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => setMode('none')}>{t('common.t001')}</Button>
              <Button type="button" size="sm" disabled={busy} onClick={submitForm}>
                {mode === 'credit' ? t('stars.confirmAward') : t('stars.confirmRedeem')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {recent.length > 0 && (
        <div className="divide-y divide-border/50 py-1">
          {recent.map(entry => (
            <div key={entry.id} className="flex items-center justify-between gap-2 py-2 text-xs">
              <div className="min-w-0">
                <span className={entry.status === 'void' ? 'line-through text-muted-foreground' : 'text-foreground'}>
                  {entry.title}
                </span>
                {entry.note && <span className="ml-2 text-muted-foreground">{entry.note}</span>}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={entry.status === 'void' ? 'text-muted-foreground line-through' : entry.stars > 0 ? 'font-medium text-status-success' : 'font-medium text-status-warning'}>
                  {entry.stars > 0 ? `+${entry.stars}★` : `${entry.stars}★`}
                </span>
                {entry.status === 'committed' && (entry.kind === 'credit' || entry.kind === 'expense') && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-6"
                    title={t('stars.undoBtn')}
                    disabled={busy}
                    onClick={() => voidRow.mutate(entry.id)}
                  >
                    <RotateCcw className="size-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </ListGroup>
  );
}
