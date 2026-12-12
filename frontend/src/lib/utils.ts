import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { RiskLevel, SeverityLevel } from '../types/truthlens';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export const RISK_LEVEL_META: Record<
  RiskLevel,
  { label: string; badgeClass: string; accentHex: string }
> = {
  low: {
    label: 'Low Risk',
    badgeClass: 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/25',
    accentHex: '#16A34A',
  },
  moderate: {
    label: 'Moderate Risk',
    badgeClass: 'bg-[#D97706]/10 text-[#B45309] border-[#D97706]/25',
    accentHex: '#D97706',
  },
  high: {
    label: 'High Risk',
    badgeClass: 'bg-[#DC2626]/10 text-[#B91C1C] border-[#DC2626]/25',
    accentHex: '#DC2626',
  },
  critical: {
    label: 'Critical Risk',
    badgeClass: 'bg-[#DC2626]/15 text-[#991B1B] border-[#DC2626]/35',
    accentHex: '#DC2626',
  },
  inconclusive: {
    label: 'Inconclusive',
    badgeClass: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
    accentHex: '#64748B',
  },
};

export const SEVERITY_META: Record<SeverityLevel, string> = {
  info: 'bg-[#F1F5F9] text-[#475569] border-[#E5EAF1]',
  low: 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/25',
  moderate: 'bg-[#D97706]/10 text-[#B45309] border-[#D97706]/25',
  high: 'bg-[#DC2626]/10 text-[#B91C1C] border-[#DC2626]/25',
  critical: 'bg-[#DC2626]/15 text-[#991B1B] border-[#DC2626]/35',
};

export function formatUtcTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}
