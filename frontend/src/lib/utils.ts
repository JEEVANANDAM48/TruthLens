import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { RiskLevel, SeverityLevel } from '../types/truthlens';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export const RISK_LEVEL_META: Record<
  RiskLevel,
  { label: string; darkBadge: string; lightBadge: string; accentHex: string }
> = {
  low: {
    label: 'Low Risk',
    darkBadge: 'bg-[#20B889]/15 text-[#20B889] border-[#20B889]/35',
    lightBadge: 'bg-[#20B889]/15 text-[#0E7454] border-[#20B889]/40',
    accentHex: '#20B889',
  },
  moderate: {
    label: 'Moderate Risk',
    darkBadge: 'bg-[#E8A33C]/15 text-[#E8A33C] border-[#E8A33C]/35',
    lightBadge: 'bg-[#E8A33C]/15 text-[#9A610D] border-[#E8A33C]/40',
    accentHex: '#E8A33C',
  },
  high: {
    label: 'High Risk',
    darkBadge: 'bg-[#E45865]/15 text-[#E45865] border-[#E45865]/35',
    lightBadge: 'bg-[#E45865]/15 text-[#B42333] border-[#E45865]/40',
    accentHex: '#E45865',
  },
  critical: {
    label: 'Critical Risk',
    darkBadge: 'bg-[#E45865]/25 text-[#FF8A95] border-[#E45865]/50',
    lightBadge: 'bg-[#E45865]/20 text-[#9F1222] border-[#E45865]/50',
    accentHex: '#E45865',
  },
  inconclusive: {
    label: 'Inconclusive',
    darkBadge: 'bg-slate-400/15 text-slate-300 border-slate-400/30',
    lightBadge: 'bg-slate-200 text-slate-700 border-slate-300',
    accentHex: '#94A3B8',
  },
};

export const SEVERITY_META: Record<SeverityLevel, string> = {
  info: 'bg-slate-200 text-slate-700 border-slate-300',
  low: 'bg-[#20B889]/15 text-[#0E7454] border-[#20B889]/35',
  moderate: 'bg-[#E8A33C]/15 text-[#9A610D] border-[#E8A33C]/40',
  high: 'bg-[#E45865]/15 text-[#B42333] border-[#E45865]/40',
  critical: 'bg-[#E45865]/25 text-[#9F1222] border-[#E45865]/55',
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
