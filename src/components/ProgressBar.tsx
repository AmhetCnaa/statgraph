interface ProgressBarProps {
  label?: string;
}

export function ProgressBar({ label }: ProgressBarProps) {
  return (
    <div className="w-full space-y-2">
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/[0.07]">
        <div className="animate-monograph-progress absolute inset-y-0 left-0 w-1/2 rounded-full bg-zinc-200" />
      </div>
      {label && (
        <p className="text-[12px] text-zinc-400">
          {label}
        </p>
      )}
    </div>
  );
}
