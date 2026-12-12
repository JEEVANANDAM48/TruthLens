import type { TrustReport } from '../../types/truthlens';

export const ILLUSTRATIVE_SPECIMEN_REPORT: TrustReport = {
  scan_id: 'specimen-demo',
  title: 'Urgent Account Suspension SMS & Lookalike URL',
  category: 'url',
  status: 'completed',
  risk_level: 'high',
  overall_risk_score: 78,
  model_confidence: 0.84,
  provenance_status: 'absent',
  summary:
    'High risk indicator (78/100 risk score, 84% model confidence). Multiple independent lexical and structural indicators align with credential-phishing campaigns.',
  explanation:
    'Trust Fusion synthesized 2 independent signal groups (URL structural reputation and message urgency analysis) while keeping risk severity separate from model certainty. The domain mimics a recognized financial brand and was paired with high-urgency language requesting immediate credential confirmation.',
  recommended_actions: [
    'Do not open the link or enter account credentials on the destination page.',
    'Navigate independently to your institution’s official domain or app to verify account status.',
    'Preserve the original message headers if reporting to your security or fraud team.',
  ],
  limitations: [
    'Illustrative specimen report for interface inspection; not generated from a live Phase 2 model call.',
    'URL reputation snapshots reflect conditions at inspection time and can change rapidly.',
  ],
  engine_results: [
    {
      engine_id: 'url-threat-intel',
      engine_version: 'specimen-0.1',
      model_name: 'planned:whois-tls-lexical-ensemble',
      status: 'completed',
      risk_score: 82,
      model_confidence: 0.88,
      summary: 'Detected lookalike domain pattern and recently issued leaf certificate.',
      limitations: 'Historical passive DNS coverage may lag for domains under 24 hours old.',
      latency_ms: 184,
      evidence: [],
    },
    {
      engine_id: 'text-scam-transformer',
      engine_version: 'specimen-0.1',
      model_name: 'planned:roberta-phishing-scam-classifier',
      status: 'completed',
      risk_score: 74,
      model_confidence: 0.8,
      summary: 'Message exhibits artificial deadline pressure and account-lock coercion.',
      limitations: 'Short SMS messages lack broader conversational context.',
      latency_ms: 92,
      evidence: [],
    },
  ],
  evidence_items: [
    {
      id: 'ev-1',
      severity: 'high',
      indicator_type: 'homoglyph_domain',
      title: 'Lookalike domain structure detected',
      description:
        'Hostname inserts hyphenated verification tokens adjacent to a financial keyword without matching official registrant records.',
      region_or_timestamp: {
        label: 'Host segment',
        coordinates: 'secure-account-verify[.]example',
      },
    },
    {
      id: 'ev-2',
      severity: 'moderate',
      indicator_type: 'coercive_urgency',
      title: 'Time-bound suspension threat',
      description:
        'Text instructs recipient to authenticate within 30 minutes to prevent permanent lockout.',
      region_or_timestamp: {
        label: 'Text span',
        coordinates: 'Chars 14–96',
      },
    },
    {
      id: 'ev-3',
      severity: 'info',
      indicator_type: 'provenance_missing',
      title: 'No cryptographic content provenance',
      description: 'Submitted artifact carries no verifiable C2PA or signed origin assertion.',
      region_or_timestamp: null,
    },
  ],
  fusion_version: '1.0.0',
  generated_at: '2026-12-12T16:30:00Z',
  is_illustrative_specimen: true,
};
