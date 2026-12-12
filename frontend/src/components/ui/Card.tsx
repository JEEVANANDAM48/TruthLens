import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface CardProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'subtle';
}

export function Card({ children, className, variant = 'default' }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-[#E5EAF1]',
        variant === 'default' ? 'bg-white shadow-card' : 'bg-[#F1F5F9]',
        className,
      )}
    >
      {children}
    </div>
  );
}
