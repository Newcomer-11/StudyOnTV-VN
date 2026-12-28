import { t } from '@/i18n';
import type { ReactNode } from 'react';
import type { Rules } from '@/schema';
import { ListGroup, ListRow } from '@/components/ui/list';
import { NumberPicker } from '@/components/ui/number-picker';

/** Extra reward/scoring rules: star wallet rewards, per-question timer, difficulty rewards/penalties, and free allowances. */
export default function ExtraTimeRules({
  c,
  change,
  toggle,
  number,
}: {
  c: Rules;
  change: (key: any, value: any) => void;
  toggle: (key: any) => ReactNode;
  number: (key: any, min: number, max: number) => ReactNode;
}) {
  return (
    <ListGroup id="setting-extra-time" title={t('v4.rulesExtraTime')}>
      <ListRow title={t('rules.starRewardTitle')} hint={t('rules.starRewardDesc')}>
        {toggle('starRewardEnabled')}
      </ListRow>

      {c.starRewardEnabled && (
        <ListRow title={t('rules.minutesPerStar')}>
          <NumberPicker
            label={t('rules.minutesPerStar')}
            value={Number(c.minutesPerStar) || 5}
            min={1}
            max={60}
            step={1}
            unit={t('common.t024')}
            presets={[1, 2, 5, 10, 15, 20]}
            onChange={v => change('minutesPerStar', v)}
          />
        </ListRow>
      )}

      <ListRow title={t('rules.questionTimeLimitTitle')} hint={t('rules.questionTimeLimitDesc')}>
        <NumberPicker
          label={t('rules.questionTimeLimitTitle')}
          value={Number(c.questionTimeLimitSec) || 0}
          min={0}
          max={300}
          step={5}
          unit={t('common.t030')}
          presets={[0, 15, 30, 45, 60, 90, 120]}
          onChange={v => change('questionTimeLimitSec', v > 0 && v < 10 ? 10 : v)}
        />
      </ListRow>

      <ListRow title={t('rules.t052')}>
        {toggle('difficultyRewardEnabled')}
      </ListRow>

      {c.difficultyRewardEnabled &&
        [1, 2, 3, 4, 5].map(star => (
          <ListRow key={star} title={<>{'★'.repeat(star)} {t('rules.t079')}</>}>
            <div className="flex flex-wrap items-center gap-2">
              <NumberPicker
                label={star + t('rules.t080')}
                value={Number((c.difficultyRewards as any)?.[star]) || 1}
                min={0.1}
                max={120}
                step={0.1}
                unit={t('common.t024')}
                presets={[0.5, 1, 2, 3, 5, 10]}
                onChange={v => change(`difficultyRewards.${star}`, v)}
              />
              <NumberPicker
                label={t('rules.penaltyLabel', { p1: star })}
                value={Number((c.difficultyPenalties as any)?.[star]) || 0}
                min={0}
                max={60}
                step={0.5}
                unit={t('rules.penaltyUnit')}
                presets={[0, 0.5, 1, 2, 3, 5]}
                onChange={v => change(`difficultyPenalties.${star}`, v)}
              />
            </div>
          </ListRow>
        ))}

      <ListRow title={t('rules.minUnlockTitle')} hint={t('rules.minUnlockDesc')}>
        {number('minUnlockMinutes', 0, 120)}
      </ListRow>

      <ListRow title={t('rules.maxRoundRewardTitle')} hint={t('rules.maxRoundRewardDesc')}>
        {number('maxRoundRewardMinutes', 0, 180)}
      </ListRow>

      <ListRow title={t('rules.t102')}>
        {number('dailyFreeMinutes', 0, 120)}
      </ListRow>

      <ListRow title={t('rules.t103')}>
        {number('bootFreeMinutes', 0, 120)}
      </ListRow>

      {c.bootFreeMinutes > 0 && (
        <ListRow title={t('rules.t104')}>
          {number('bootFreeIntervalMinutes', 0, 1440)}
        </ListRow>
      )}
    </ListGroup>
  );
}
