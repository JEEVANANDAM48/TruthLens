import { cn } from '../../lib/utils';

interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
}

export function BrandLogo({ className, showWordmark = true }: BrandLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="28"
          height="28"
          rx="8"
          fill="#10243C"
          stroke="#21C5E8"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <circle cx="16" cy="16" r="7.5" stroke="#21C5E8" strokeWidth="1.6" />
        <path
          d="M16 5.5V8.5M16 23.5V26.5M5.5 16H8.5M23.5 16H26.5"
          stroke="#8066E8"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="2.75" fill="#21C5E8" />
      </svg>
      {showWordmark ? (
        <span className="text-base font-semibold tracking-tight text-[#F5F7FB]">
          Truth<span className="text-[#21C5E8]">Lens</span>
        </span>
      ) : null}
    </span>
  );
}
