import { cn } from '../../lib/utils';

interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
}

export function BrandLogo({ className, showWordmark = true }: BrandLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="28" height="28" rx="7" fill="#172033" />
        <circle cx="16" cy="16" r="7" stroke="#FFFFFF" strokeWidth="1.8" />
        <circle cx="16" cy="16" r="2.75" fill="#2563EB" />
      </svg>
      {showWordmark ? (
        <span className="text-[15px] font-semibold tracking-tight text-[#172033]">
          TruthLens
        </span>
      ) : null}
    </span>
  );
}
