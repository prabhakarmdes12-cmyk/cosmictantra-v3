import type { KashiHandoverScope } from './types';

/**
 * WF19 <-> WF12 Kashi Sahayak V4 Handover Interface.
 *
 * Implements the read/consent boundary described in
 * `docs/KASHI_SAHAYAK_V4_PRESERVATION_UPGRADE_BLUEPRINT.md` (§2 K13, §4, §5)
 * without touching Kashi's existing conversation core (`src/lib/ai/*`, `src/lib/kashi/*`).
 *
 * Trust invariants:
 *  - No raw Kashi conversation transcripts are transferred automatically.
 *  - Only explicit, revocable Seeker-consented fields are shared into a WF12 session.
 *  - Practitioners inspect ONLY the redacted handover packet when consent is active.
 */

export const ALL_KASHI_HANDOVER_SCOPES: readonly KashiHandoverScope[] = [
  'CONCERN_SUMMARY',
  'BIRTH_SNAPSHOT',
  'RECOMMENDED_QUESTIONS',
];

export interface KashiHandoverAuthorizationInput {
  consultationId: string;
  seekerAccountId: string;
  conversationRef?: string | null;
  allowedScopes: KashiHandoverScope[];
  summaryExcerpt?: string | null;
}

export interface KashiHandoverPacketView {
  authorized: boolean;
  revoked: boolean;
  conversationRef: string | null;
  allowedScopes: KashiHandoverScope[];
  summaryExcerpt: string | null;
  grantedAt: string | null;
}
