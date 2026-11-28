import { useEffect, useState } from 'react';
import { COPY, type Lang } from '../i18n';

interface SplashScreenProps {
  lang: Lang;
  onFinish: () => void;
}

export function SplashScreen({ lang, onFinish }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setExiting(true), 1150);
    const t2 = window.setTimeout(() => onFinish(), 1550);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onFinish]);

  return (
    <div
      onClick={() => {
        setExiting(true);
        window.setTimeout(onFinish, 280);
      }}
      className={`fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[#09090B] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting ? 'pointer-events-none scale-[1.03] opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-zinc-900">
          <span className="h-3 w-3 rounded-full bg-zinc-100" />
        </div>
        <h1 className="text-[28px] font-semibold tracking-[0.22em] text-zinc-100 sm:text-[34px]">
          STATGRAPHIA
        </h1>
        <p className="mt-2 font-mono text-[11px] tracking-[0.18em] text-zinc-500">
          {COPY[lang].splashTag}
        </p>
        <div className="mt-7 h-[2px] w-48 overflow-hidden rounded-full bg-white/[0.08]">
          <div className="animate-splash-line h-full w-full rounded-full bg-zinc-200" />
        </div>
      </div>
    </div>
  );
}
