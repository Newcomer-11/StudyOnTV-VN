import { useMemo, useState } from 'react';
import { t } from '@/i18n';
import { resolveMediaUrl } from '@/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  ILLUSTRATION_CATALOG,
  ILLUSTRATION_CATEGORIES,
  type IllustrationCategory,
} from './IllustrationCatalog';

const CATEGORY_LABELS: Record<IllustrationCategory, () => string> = {
  all: () => t('visuals.catAll'),
  animals: () => t('visuals.catAnimals'),
  fruits: () => t('visuals.catFruits'),
  transport: () => t('visuals.catTransport'),
  school: () => t('visuals.catSchool'),
  nature: () => t('visuals.catNature'),
  letters: () => t('visuals.catLetters'),
};

export default function IllustrationPickerDialog({
  open,
  onOpenChange,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (path: string) => void;
}) {
  const [cat, setCat] = useState<IllustrationCategory>('all');
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ILLUSTRATION_CATALOG.filter(item => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (!q) return true;
      return item.label.toLowerCase().includes(q) || item.keywords.includes(q);
    });
  }, [cat, query]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[82vh] max-w-2xl overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>{t('visuals.pickerTitle')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-2.5">
          <Input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t('visuals.pickerSearch')}
          />
          <div className="flex flex-wrap gap-1.5">
            {ILLUSTRATION_CATEGORIES.map(c => (
              <Button
                key={c}
                type="button"
                size="sm"
                variant={cat === c ? 'default' : 'outline'}
                onClick={() => setCat(c)}
              >
                {CATEGORY_LABELS[c]()}
              </Button>
            ))}
          </div>
        </div>
        <div className="mt-2 grid flex-1 grid-cols-3 gap-2.5 overflow-y-auto py-1 sm:grid-cols-4">
          {items.map(item => (
            <button
              key={item.path}
              type="button"
              onClick={() => {
                onSelect(item.path);
                onOpenChange(false);
              }}
              className="flex flex-col items-center gap-1.5 rounded-lg border bg-background p-2 text-center transition-colors hover:border-primary hover:bg-accent/50"
            >
              <div className="flex h-16 w-full items-center justify-center rounded bg-white p-1">
                <img
                  src={resolveMediaUrl(item.path)}
                  alt={item.label}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <span className="line-clamp-1 text-xs font-medium text-foreground">{item.label}</span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
