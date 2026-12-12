import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  AudioWaveform,
  Globe,
  Image,
  Lock,
  Menu,
  MessageSquare,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/forensics/BrandLogo';
import { WorkflowVisual } from '../components/forensics/WorkflowVisual';
import { ILLUSTRATIVE_SPECIMEN_REPORT } from '../components/reports/SampleReportSpecimen';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { RISK_LEVEL_META } from '../lib/utils';

const ANALYSIS_TYPES = [
  { icon: Image, name: 'Image', detail: 'Photos, screenshots, and suspected AI imagery' },
  { icon: Video, name: 'Video', detail: 'Clips checked for visual tampering and deepfakes' },
  { icon: AudioWaveform, name: 'Audio', detail: 'Voice recordings checked for synthetic speech' },
  { icon: MessageSquare, name: 'Message', detail: 'SMS, emails, and chat scams' },
  { icon: Globe, name: 'Website / URL', detail: 'Suspicious links and lookalike domains' },
];

const STEPS = [
  {
    number: '1',
    title: 'Submit what you want to check',
    detail: 'Upload a file, paste a message, or enter a link.',
  },
  {
    number: '2',
    title: 'Automated safety & signal checks',
    detail: 'TruthLens validates inputs and runs independent detection checks.',
  },
  {
    number: '3',
    title: 'Get a clear trust report',
    detail: 'See risk score, plain-language findings, and next steps.',
  },
];

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const specimenRisk = RISK_LEVEL_META[ILLUSTRATIVE_SPECIMEN_REPORT.risk_level];

  return (
    <div className="min-h-screen bg-white text-[#172033]">
      {/* Minimal Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E5EAF1] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-[#64748B] md:flex" aria-label="Primary">
            <a href="#features" className="hover:text-[#172033] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#172033] transition-colors">
              How it works
            </a>
            <a href="#security" className="hover:text-[#172033] transition-colors">
              Security
            </a>
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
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
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E5EAF1] text-[#172033] md:hidden"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t border-[#E5EAF1] bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm text-[#64748B]">
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
                How it works
              </a>
              <a href="#security" onClick={() => setMobileMenuOpen(false)}>
                Security
              </a>
              <div className="mt-1 flex gap-2 border-t border-[#E5EAF1] pt-3">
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

      {/* Compact Hero */}
      <section className="border-b border-[#E5EAF1] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-tight text-[#172033] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Know What You Can Trust.
            </h1>
            <p className="mt-4 text-base text-[#64748B] sm:text-lg">
              Check images, messages, videos and links for signs of manipulation or fraud.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/app/analyze">
                <Button size="lg" variant="primary">
                  Start Free Analysis
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <a href="#features">
                <Button size="lg" variant="secondary">
                  Explore Features
                </Button>
              </a>
            </div>
          </div>

          <div className="mt-10">
            <WorkflowVisual />
          </div>
        </div>
      </section>

      {/* Supported Analysis Types */}
      <section id="features" className="bg-[#F8FAFC] py-14 border-b border-[#E5EAF1]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-xl font-semibold tracking-tight text-[#172033]">
            What you can verify
          </h2>
          <p className="mt-1 text-sm text-[#64748B]">
            Five focused checks built for everyday digital safety.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {ANALYSIS_TYPES.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.name} className="p-4">
                  <Icon className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                  <h3 className="mt-3 text-sm font-semibold text-[#172033]">{item.name}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">{item.detail}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Three Simple Steps */}
      <section id="how-it-works" className="bg-white py-14 border-b border-[#E5EAF1]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-xl font-semibold tracking-tight text-[#172033]">How it works</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.number} className="flex gap-3.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F1F5F9] font-mono text-xs font-semibold text-[#172033]">
                  {step.number}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#172033]">{step.title}</h3>
                  <p className="mt-1 text-sm text-[#64748B]">{step.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Small Example Report */}
      <section className="bg-[#F8FAFC] py-14 border-b border-[#E5EAF1]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-[#172033]">
                Example report
              </h2>
              <p className="mt-1 text-sm text-[#64748B]">
                Clear verdicts with risk score separated from model confidence.
              </p>
            </div>
            <Link
              to="/app/reports/specimen-demo"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:underline"
            >
              View full specimen
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <Card className="mt-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAF1] pb-4">
              <div>
                <span className="text-xs text-[#64748B]">Illustrative Specimen</span>
                <h3 className="mt-0.5 text-base font-semibold text-[#172033]">
                  {ILLUSTRATIVE_SPECIMEN_REPORT.title}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <Badge className={specimenRisk.badgeClass}>{specimenRisk.label}</Badge>
                <span className="font-mono text-sm font-semibold text-[#172033]">
                  {ILLUSTRATIVE_SPECIMEN_REPORT.overall_risk_score} / 100
                </span>
              </div>
            </div>
            <p className="mt-4 text-sm text-[#172033]">
              {ILLUSTRATIVE_SPECIMEN_REPORT.summary}
            </p>
            <p className="mt-2 text-xs text-[#64748B]">
              Recommended action: {ILLUSTRATIVE_SPECIMEN_REPORT.recommended_actions[0]}
            </p>
          </Card>
        </div>
      </section>

      {/* Privacy & Security */}
      <section id="security" className="bg-white py-14 border-b border-[#E5EAF1]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-8 md:grid-cols-12 md:items-center">
            <div className="md:col-span-6">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0EA5A4]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Privacy &amp; Security
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#172033]">
                Your content stays yours
              </h2>
              <p className="mt-2 text-sm text-[#64748B]">
                TruthLens only inspects content when you submit it. Uploads are validated,
                isolated per account, and never used for silent tracking.
              </p>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 md:col-span-6">
              {[
                'Private per-user file storage',
                'SSRF protection on URL checks',
                'Binary header file validation',
                'Configurable retention & deletion',
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 rounded-lg border border-[#E5EAF1] bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-medium text-[#172033]"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-[#F8FAFC] py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#172033]">Ready to verify content?</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Open the workspace or sign in to save investigations.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/app/analyze">
              <Button variant="primary">Start Free Analysis</Button>
            </Link>
            <Link to="/app/dashboard">
              <Button variant="secondary">Open Dashboard</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-[#E5EAF1] bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo />
            <span className="text-xs text-[#64748B]">See Beyond What You See.</span>
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-[#64748B]">
            <Link to="/app/dashboard" className="hover:text-[#172033]">
              Overview
            </Link>
            <Link to="/app/analyze" className="hover:text-[#172033]">
              New Analysis
            </Link>
            <Link to="/app/threat-intel" className="hover:text-[#172033]">
              Threat Intelligence
            </Link>
            <Link to="/auth?mode=login" className="hover:text-[#172033]">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
