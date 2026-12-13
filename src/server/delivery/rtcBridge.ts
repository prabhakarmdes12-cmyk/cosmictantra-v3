import crypto from 'node:crypto';

/**
 * Ephemeral RFC 5766 HMAC-SHA1 TURN/STUN credentials helper mirroring
 * `src/app/api/rtc/turn-credentials/route.ts` without touching V1 routes.
 */
const CREDENTIAL_TTL_SECONDS = 30 * 60;

const GOOGLE_PUBLIC_STUN = [
  'stun:stun.l.google.com:19302',
  'stun:stun1.l.google.com:19302',
];

export interface RtcIceConfiguration {
  ttlSeconds: number;
  turnConfigured: boolean;
  relayAvailable: boolean;
  recommendedIceTransportPolicy: 'all' | 'relay';
  iceServers: Array<{ urls: string | string[]; username?: string; credential?: string }>;
}

export function issueEphemeralIceConfig(participantId: string): RtcIceConfiguration {
  const iceServers: RtcIceConfiguration['iceServers'] = [{ urls: GOOGLE_PUBLIC_STUN }];

  const turnUrls = (process.env.TURN_URLS || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);
  const turnSecret = process.env.TURN_STATIC_AUTH_SECRET || '';

  const turnConfigured = turnUrls.length > 0 && turnSecret.length > 0;
  if (turnConfigured) {
    const unixExpiry = Math.floor(Date.now() / 1000) + CREDENTIAL_TTL_SECONDS;
    const username = `${unixExpiry}:${participantId}`;
    const credential = crypto.createHmac('sha1', turnSecret).update(username).digest('base64');
    iceServers.push({ urls: turnUrls, username, credential });
  }

  return {
    ttlSeconds: CREDENTIAL_TTL_SECONDS,
    turnConfigured,
    relayAvailable: turnConfigured,
    recommendedIceTransportPolicy: 'all',
    iceServers,
  };
}
