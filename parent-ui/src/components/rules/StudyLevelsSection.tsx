import { t } from '@/i18n';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ListGroup, ListRow } from '@/components/ui/list';

type StudyLevel = {
  id: string;
  name: string;
  bank: string;
  subject: string;
  level: string;
  questionCount: number;
  timeLimitSec: number;
  enabled: boolean;
  availableCount?: number;
};

type LevelsResponse = {
  enabled: boolean;
  wrongReviewEnabled: boolean;
  wrongReviewName: string;
  wrongReviewMinCount: number;
  wrongCount: number;
  levels: StudyLevel[];
};

export default function StudyLevelsSection({ sessionId }: { sessionId: number }) {
  const client = useQueryClient();
  const query = useQuery<LevelsResponse>({
    queryKey: ['study-levels', sessionId],
    queryFn: () => api('/api/levels'),
  });
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [bank, setBank] = useState('');
  const [grade, setGrade] = useState('');
  const [qCount, setQCount] = useState('0');
  const [timeSec, setTimeSec] = useState('0');

  const save = useMutation({
    mutationFn: (payload: any) => api('/api/levels', 'PUT', payload),
    onSuccess: (next: LevelsResponse) => {
      client.setQueryData(['study-levels', sessionId], next);
      void client.invalidateQueries({ queryKey: ['state', sessionId] });
      toast.success(t('levels.savedToast'));
    },
    onError: (e: any) => toast.error(e?.message || t('common.t008')),
  });

  const data = query.data;
  if (!data) return null;

  const persist = (patch: Partial<LevelsResponse>) => {
    save.mutate({
      enabled: data.enabled,
      wrongReviewEnabled: data.wrongReviewEnabled,
      wrongReviewName: data.wrongReviewName,
      wrongReviewMinCount: data.wrongReviewMinCount,
      levels: data.levels.map(lv => ({
        id: lv.id,
        name: lv.name,
        bank: lv.bank,
        subject: lv.subject,
        level: lv.level,
        questionCount: lv.questionCount,
        timeLimitSec: lv.timeLimitSec,
        enabled: lv.enabled,
      })),
      ...patch,
    });
  };

  const addLevel = () => {
    const cleanName = name.trim();
    if (!cleanName) { toast.error(t('levels.nameRequired')); return; }
    const countNum = Math.max(0, Math.min(100, parseInt(qCount, 10) || 0));
    const secRaw = parseInt(timeSec, 10) || 0;
    const secNum = secRaw === 0 ? 0 : Math.max(10, Math.min(300, secRaw));
    const nextLevels = [
      ...data.levels,
      {
        id: '',
        name: cleanName,
        bank: bank.trim(),
        subject: subject.trim(),
        level: grade.trim(),
        questionCount: countNum,
        timeLimitSec: secNum,
        enabled: true,
      },
    ];
    persist({ levels: nextLevels });
    setName(''); setSubject(''); setBank(''); setGrade(''); setQCount('0'); setTimeSec('0');
    setAdding(false);
  };

  const removeLevel = (id: string) => {
    persist({ levels: data.levels.filter(lv => lv.id !== id) });
  };

  const toggleLevel = (id: string, enabled: boolean) => {
    persist({ levels: data.levels.map(lv => (lv.id === id ? { ...lv, enabled } : lv)) });
  };

  return (
    <ListGroup id="setting-study-levels" title={t('levels.sectionTitle')}>
      <ListRow title={t('levels.enableTitle')} hint={t('levels.enableDesc')}>
        <Switch checked={data.enabled} disabled={save.isPending} onCheckedChange={v => persist({ enabled: v })} />
      </ListRow>

      <ListRow
        title={t('levels.wrongReviewTitle')}
        hint={t('levels.wrongReviewDesc', { p1: data.wrongCount, p2: data.wrongReviewMinCount })}
      >
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={1}
            max={50}
            className="w-16 text-center"
            aria-label={t('levels.wrongReviewMinLabel')}
            value={data.wrongReviewMinCount}
            onChange={e => {
              const v = Math.max(1, Math.min(50, parseInt(e.target.value, 10) || 1));
              persist({ wrongReviewMinCount: v });
            }}
          />
          <Switch
            checked={data.wrongReviewEnabled}
            disabled={save.isPending}
            onCheckedChange={v => persist({ wrongReviewEnabled: v })}
          />
        </div>
      </ListRow>

      {data.levels.map(lv => (
        <ListRow
          key={lv.id}
          title={lv.name}
          hint={t('levels.itemDesc', {
            p1: [lv.subject, lv.level, lv.bank].filter(Boolean).join(' · ') || t('levels.allScope'),
            p2: lv.availableCount ?? 0,
            p3: lv.questionCount > 0 ? lv.questionCount : t('levels.defaultRule'),
          })}
        >
          <div className="flex items-center gap-2">
            <Switch
              checked={lv.enabled}
              disabled={save.isPending}
              onCheckedChange={v => toggleLevel(lv.id, v)}
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={t('common.t011')}
              disabled={save.isPending}
              onClick={() => removeLevel(lv.id)}
            >
              <Trash2 className="size-4 text-muted-foreground" />
            </Button>
          </div>
        </ListRow>
      ))}

      {adding ? (
        <div className="space-y-3 py-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Input placeholder={t('levels.namePlaceholder')} value={name} onChange={e => setName(e.target.value)} maxLength={40} />
            <Input placeholder={t('levels.subjectPlaceholder')} value={subject} onChange={e => setSubject(e.target.value)} maxLength={32} />
            <Input placeholder={t('levels.gradePlaceholder')} value={grade} onChange={e => setGrade(e.target.value)} maxLength={32} />
            <Input placeholder={t('levels.bankPlaceholder')} value={bank} onChange={e => setBank(e.target.value)} maxLength={64} />
            <Input type="number" min={0} max={100} placeholder={t('levels.countPlaceholder')} value={qCount} onChange={e => setQCount(e.target.value)} />
            <Input type="number" min={0} max={300} placeholder={t('levels.timePlaceholder')} value={timeSec} onChange={e => setTimeSec(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setAdding(false)}>{t('common.t001')}</Button>
            <Button type="button" size="sm" disabled={save.isPending} onClick={addLevel}>{t('levels.saveBtn')}</Button>
          </div>
        </div>
      ) : (
        data.levels.length < 20 && (
          <div className="py-3">
            <Button type="button" size="sm" variant="outline" onClick={() => setAdding(true)}>
              <Plus className="size-4" />
              {t('levels.addBtn')}
            </Button>
          </div>
        )
      )}
    </ListGroup>
  );
}
