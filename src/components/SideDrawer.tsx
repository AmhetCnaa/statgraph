import { useState } from 'react';
import { ChevronDown, ExternalLink, Github, Instagram, X } from 'lucide-react';
import { COPY, type Lang } from '../i18n';

interface SideDrawerProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
}

export function SideDrawer({ open, lang, onClose }: SideDrawerProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const t = COPY[lang];

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-50 transition-all duration-300 ${
        open ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Slide-over panel */}
      <aside
        className={`absolute top-0 right-0 flex h-full w-full max-w-[380px] flex-col border-l border-white/[0.08] bg-[#111114] transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
          <span className="text-[14px] font-semibold text-zinc-100">
            {t.menuTitle}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-zinc-400 transition-colors hover:text-zinc-100"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* FAQ Accordion */}
          <div>
            <h3 className="mb-3 font-mono text-[10.5px] tracking-[0.12em] text-zinc-500 uppercase">
              {t.faqHeading}
            </h3>
            <div className="space-y-2">
              {t.faqs.map((item, idx) => {
                const isOpen = openIdx === idx;
                return (
                  <div
                    key={item.q}
                    className="overflow-hidden rounded-xl border border-white/[0.07] bg-[#18181C]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIdx(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] font-medium text-zinc-200 transition-colors hover:text-white"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-zinc-200' : ''
                        }`}
                        strokeWidth={1.6}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-white/[0.05] px-4 py-3 text-[12.5px] leading-relaxed text-zinc-400">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Developer Instagram Card */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#18181C] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-100">
                <Instagram className="h-4 w-4" strokeWidth={1.6} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-zinc-100">
                  {t.followDev}
                </div>
                <div className="truncate text-[11.5px] text-zinc-400">
                  {t.followDevSub}
                </div>
              </div>
            </div>
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <a
                href="https://instagram.com/amhetcna"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-zinc-100 px-3 py-2 text-[12px] font-medium text-zinc-950 transition-colors hover:bg-white"
              >
                <Instagram className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>@amhetcna</span>
              </a>
              <a
                href="https://github.com/amhetcnaa"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3 py-2 text-[12px] font-medium text-zinc-100 transition-colors hover:border-white/30 hover:bg-white/[0.1]"
              >
                <Github className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>@amhetcnaa</span>
                <ExternalLink className="h-3 w-3 opacity-60" strokeWidth={1.8} />
              </a>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
