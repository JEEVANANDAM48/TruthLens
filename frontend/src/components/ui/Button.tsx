import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'light';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    'bg-[#21C5E8] text-[#080F1D] font-semibold hover:bg-[#3ad1f1] shadow-sm shadow-[#21C5E8]/20',
  secondary:
    'bg-[#10243C] text-[#F5F7FB] border border-slate-500/30 hover:border-[#21C5E8]/60 hover:bg-[#152e4c]',
  ghost: 'text-slate-300 hover:text-[#F5F7FB] hover:bg-white/5',
  danger: 'bg-[#E45865]/15 text-[#FF8A95] border border-[#E45865]/40 hover:bg-[#E45865]/25',
  light: 'bg-[#080F1D] text-[#F5F7FB] hover:bg-[#10243C]',
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs rounded-md',
  md: 'h-10 px-4 text-sm rounded-lg',
  lg: 'h-11 px-5 text-sm rounded-lg',
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 disabled:opacity-50 disabled:pointer-events-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}
