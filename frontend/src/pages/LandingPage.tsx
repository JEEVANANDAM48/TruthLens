import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  AudioWaveform,
  CheckCircle2,
  Eye,
  FileSearch,
  Globe,
  Image,
  Layers,
  Lock,
  Menu,
  MessageSquareWarning,
  Shield,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/forensics/BrandLogo';
import { HeroForensicCanvas } from '../components/forensics/HeroForensicCanvas';
import { InvestigationReportView } from '../components/reports/InvestigationReportView';
import { ILLUSTRATIVE_SPECIMEN_REPORT } from '../components/reports/SampleReportSpecimen';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const ANALYSIS_CATEGORIES = [
  {
    icon: Image,
    title: 'Image Authenticity',
    phase: 'Phase 2 Engine',
    summary:
      'Inspect frequency-domain anomalies, boundary blending artifacts, and embedded metadata before trusting visual proof.',
  },
  {
    icon: Video,
    title: 'Video Deepfake Detection',
    phase: 'Phase 3 Pipeline',
    summary:
      'Asynchronous keyframe extraction, temporal landmark stability, and audio-visual sync verification.',
  },
  {
    icon: AudioWaveform,
    title: 'Synthetic Audio Detection',
    phase: 'Phase 3 Pipeline',
    summary:
      'Spectral and neural-vocoder artifact inspection designed to flag cloned voice scams and spoofed recordings.',
  },
  {
    icon: MessageSquareWarning,
    title: 'Scam Message Analysis',
    phase: 'Phase 2 Engine',
    summary:
      'Evaluate coercive urgency, brand impersonation patterns, and social-engineering tactics across SMS, email, and chat.',
  },
  {
    icon: Globe,
    title: 'Suspicious URL & Phishing',
    phase: 'Phase 2 Engine',
    summary:
      'Inspect lookalike hostnames, TLS signals, and domain reputation behind strict SSRF and private-IP guardrails.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Submit & Validate Safely',
    detail:
      'Uploads undergo magic-byte signature verification and size limits; URLs pass DNS and private-IP SSRF checks before any inspection.',
  },
  {
    step: '02',
    title: 'Independent Engine Probes',
    detail:
      'Specialized engines evaluate visual, acoustic, linguistic, or network signals while documenting model version and limitations.',
  },
  {
    step: '03',
    title: 'Trust Fusion Calibration',
    detail:
      'Correlated signals are deduplicated, missing engines penalize certainty, and risk score remains strictly separate from model confidence.',
  },
  {
    step: '04',
    title: 'Actionable Forensic Report',
    detail:
      'Review evidence items, provenance status, plain-language reasoning, and explicit inconclusive verdicts when evidence falls short.',
  },
];

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#080F1D] text-[#F5F7FB]">
      {/* Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-400/15 bg-[#080F1D]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus-visible:outline-none">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm text-slate-300 md:flex" aria-label="Primary">
            <a href="#categories" className="hover:text-[#F5F7FB] transition-colors">
              Capabilities
            </a>
            <a href="#how-it-works" className="hover:text-[#F5F7FB] transition-colors">
              Methodology
            </a>
            <a href="#example-report" className="hover:text-[#F5F7FB] transition-colors">
              Sample Report
            </a>
            <a href="#security" className="hover:text-[#F5F7FB] transition-colors">
              Security &amp; Privacy
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link to="/auth?mode=login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link to="/app/analyze">
              <Button variant="primary" size="sm">
                Start Free Analysis
              </Button>
            </Link>
          </div>

          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-500/30 text-slate-200 md:hidden"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t border-slate-400/15 bg-[#0C172B] px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm text-slate-200">
              <a href="#categories" onClick={() => setMobileMenuOpen(false)}>
                Capabilities
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
                Methodology
              </a>
              <a href="#example-report" onClick={() => setMobileMenuOpen(false)}>
                Sample Report
              </a>
              <a href="#security" onClick={() => setMobileMenuOpen(false)}>
                Security &amp; Privacy
              </a>
              <div className="mt-2 flex gap-2 border-t border-slate-600/30 pt-3">
                <Link to="/auth?mode=login" className="flex-1">
                  <Button variant="secondary" className="w-full">
                    Sign in
                  </Button>
                </Link>
                <Link to="/app/analyze" className="flex-1">
                  <Button variant="primary" className="w-full">
                    Start Analysis
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      {/* Hero Section */}
      <section className="forensic-grid relative overflow-hidden border-b border-slate-400/15">
        <div
          className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-[#21C5E8]/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-22">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Badge className="border-[#21C5E8]/35 bg-[#21C5E8]/10 text-[#21C5E8]">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                Digital Trust &amp; Forensic Verification
              </Badge>

              <h1 className="mt-5 text-4xl font-bold tracking-tight text-[#F5F7FB] sm:text-5xl">
                See Beyond What You See.
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
                Verify before you trust. TruthLens combines multi-modal forensic inspection,
                content provenance checks, and an evidence-calibrated Trust Fusion engine to help
                investigators and everyday users assess suspicious media, messages, and links.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/app/analyze">
                  <Button size="lg" variant="primary">
                    Start Free Analysis
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <Link to="/app/dashboard">
                  <Button size="lg" variant="secondary">
                    Explore the Platform
                  </Button>
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-500/20 pt-6 text-xs text-slate-400">
                <div>
                  <span className="block font-mono text-sm font-semibold text-[#F5F7FB]">
                    Risk ≠ Confidence
                  </span>
                  <span className="mt-1 block">
                    Severity and evidentiary certainty are always reported separately.
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-sm font-semibold text-[#F5F7FB]">
                    Honest Inconclusive
                  </span>
                  <span className="mt-1 block">
                    Weak or partial signals never produce fabricated certainty.
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <HeroForensicCanvas />
            </div>
          </div>
        </div>
      </section>

      {/* Supported Analysis Categories */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="font-mono text-xs uppercase tracking-wider text-[#21C5E8]">
            Analysis Modalities
          </span>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#F5F7FB] sm:text-3xl">
            Unified verification across five digital threat surfaces
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
            Each modality runs behind an explicit validation boundary and reports engine readiness
            transparently.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ANALYSIS_CATEGORIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-slate-400/15 bg-[#10243C]/65 p-6 transition-colors hover:border-[#21C5E8]/40"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#21C5E8]/30 bg-[#080F1D] text-[#21C5E8]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">{item.phase}</span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#F5F7FB]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.summary}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How TruthLens Works */}
      <section
        id="how-it-works"
        className="border-y border-slate-400/15 bg-[#0C172B]/70 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-wider text-[#8066E8]">
              Verification Pipeline
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#F5F7FB] sm:text-3xl">
              How TruthLens evaluates digital evidence
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.step}
                className="rounded-xl border border-slate-400/15 bg-[#080F1D]/85 p-5"
              >
                <span className="font-mono text-xs font-semibold text-[#21C5E8]">
                  STEP {step.step}
                </span>
                <h3 className="mt-2 text-base font-semibold text-[#F5F7FB]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-400/15 bg-[#10243C]/55 p-6">
            <Layers className="h-5 w-5 text-[#21C5E8]" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-[#F5F7FB]">
              Non-Naïve Trust Fusion
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Correlated detectors are grouped so repeated indicators never inflate risk scores.
              Missing or failed engines reduce model confidence instead of being ignored.
            </p>
          </div>
          <div className="rounded-xl border border-slate-400/15 bg-[#10243C]/55 p-6">
            <FileSearch className="h-5 w-5 text-[#8066E8]" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-[#F5F7FB]">
              Evidence &amp; Limitations Upfront
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Every investigation report lists model version, provenance state, concrete signal
              indicators, and explicit caveats such as recompression or short text length.
            </p>
          </div>
          <div className="rounded-xl border border-slate-400/15 bg-[#10243C]/55 p-6">
            <Eye className="h-5 w-5 text-[#20B889]" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-[#F5F7FB]">
              Explicit User Action Only
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Neither the web workspace nor the Manifest V3 extension collects browsing history or
              uploads content silently. Nothing leaves your session until you submit it.
            </p>
          </div>
        </div>
      </section>

      {/* Example Investigation Report */}
      <section
        id="example-report"
        className="border-y border-slate-400/15 bg-[#0C172B]/65 py-16"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-wider text-[#21C5E8]">
                Forensic Report Experience
              </span>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#F5F7FB] sm:text-3xl">
                Example Investigation Report
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                High-contrast light report canvas engineered for clear evidence auditing and
                decision-making.
              </p>
            </div>
            <Link to="/app/reports/specimen-demo">
              <Button variant="secondary" size="sm">
                Open Full Specimen View
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </div>

          <InvestigationReportView report={ILLUSTRATIVE_SPECIMEN_REPORT} />
        </div>
      </section>

      {/* Privacy & Security Section */}
      <section id="security" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-400/20 bg-[#10243C]/70 p-8 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <Badge className="border-[#20B889]/35 bg-[#20B889]/10 text-[#20B889]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Security-First Architecture
              </Badge>
              <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#F5F7FB] sm:text-3xl">
                Built like a digital forensics lab, hardened like production infrastructure
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                TruthLens enforces defense-in-depth across every boundary — from DNS and private-IP
                SSRF protection on URL inspections to magic-byte binary verification and Row Level
                Security isolation in PostgreSQL.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-6">
              {[
                'SSRF & Private IPv4/IPv6 Blocklist',
                'Binary Magic-Byte Upload Verification',
                'Private Storage & Strict RLS Policies',
                'Server-Only Trust Verdict Signing',
                'Configurable Data Retention & Deletion',
                'Minimal-Permission MV3 Extension',
              ].map((control) => (
                <div
                  key={control}
                  className="flex items-center gap-2.5 rounded-lg border border-slate-400/15 bg-[#080F1D]/80 px-3.5 py-3 text-xs font-medium text-slate-200"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#20B889]"
                    aria-hidden="true"
                  />
                  <span>{control}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-20 text-center sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#21C5E8]/25 bg-gradient-to-b from-[#10243C] to-[#080F1D] px-6 py-12">
          <ShieldCheck className="mx-auto h-9 w-9 text-[#21C5E8]" aria-hidden="true" />
          <h2 className="mt-4 text-2xl font-bold tracking-tight text-[#F5F7FB] sm:text-3xl">
            Verify before you trust.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-300">
            Explore the TruthLens Intelligence Center, inspect system readiness, or create an
            account to connect your workspace.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/app/analyze">
              <Button size="lg" variant="primary">
                Start Free Analysis
              </Button>
            </Link>
            <Link to="/auth?mode=signup">
              <Button size="lg" variant="secondary">
                Create Analyst Account
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-400/15 bg-[#060B16] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <BrandLogo />
            <p className="mt-2 text-xs text-slate-400">
              See Beyond What You See. Verify Before You Trust.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs text-slate-400">
            <Link to="/app/dashboard" className="hover:text-slate-200">
              Dashboard
            </Link>
            <Link to="/app/analyze" className="hover:text-slate-200">
              Intelligence Center
            </Link>
            <Link to="/app/threat-intel" className="hover:text-slate-200">
              Threat Intelligence
            </Link>
            <Link to="/auth?mode=login" className="hover:text-slate-200">
              Authentication
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
