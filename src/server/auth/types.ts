export const USER_ROLES = [
  'SEEKER',
  'ASTROLOGER',
  'PARTNER',
  'SUPPORT_OPERATOR',
  'ADMIN',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface SessionPrincipal {
  sessionId: string;
  accountId: string;
  displayName: string | null;
  phone: string | null;
  roles: UserRole[];
  activeRole: UserRole;
  expiresAt: Date;
}

export interface AuthErrorPayload {
  error: string;
  code:
    | 'UNAUTHENTICATED'
    | 'FORBIDDEN_ROLE'
    | 'FORBIDDEN_OWNERSHIP'
    | 'OTP_INVALID'
    | 'OTP_EXPIRED'
    | 'OTP_LOCKED'
    | 'INVALID_INPUT'
    | 'NOT_FOUND';
  requiredRoles?: readonly UserRole[];
}
