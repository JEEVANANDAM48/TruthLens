import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface CardProps {
  children: ReactNode;
  className?: string;
  tone?: 'dark' | 'light';
}

export function Card({ children, className, tone = 'dark' }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border transition-colors',
        tone === 'dark'
          ? 'bg-[#10243C]/75 border-slate-400/15 text-[#F5F7FB]'
          : 'bg-[#F5F7FB] border-slate-200 text-[#080F1D] shadow-panel',
        className,
      )}
    >
      {children}
    </div>
  );
}
