import { Lock } from 'lucide-react';
import type { Lang } from '../i18n';

interface ProLockCardProps {
  title: string;
  description: string;
  lang: Lang;
  onUpgrade: () => void;
}

export function ProLockCard({ title, description, lang, onUpgrade }: ProLockCardProps) {
  const isTr = lang === 'tr';
  return (
    <div className="studio-card relative overflow-hidden p-6 text-center">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-400">
        <Lock className="h-4 w-4" strokeWidth={1.7} />
      </div>
      <h3 className="mt-3 text-[15px] font-semibold text-zinc-100">{title}</h3>
      <p className="mx-auto mt-1 max-w-[44ch] text-[12.5px] text-zinc-400">
        {description}
      </p>
      <button
        type="button"
        onClick={onUpgrade}
        className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-4 py-2 text-[12px] font-semibold text-zinc-950 transition-all hover:bg-white"
      >
        {isTr ? 'STATGRAPH Pro ile Aç · ₺99/ay' : 'Unlock with Pro · $2.99/mo'}
      </button>
    </div>
  );
}
