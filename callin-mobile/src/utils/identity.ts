const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUserId(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

export type ProfileTarget = {userId: string; nickname?: string};

export type TargetResolution =
  | {ok: true; target: ProfileTarget}
  | {ok: false; reason: 'missing' | 'invalid' | 'self'};

/**
 * Validates a navigation target. Never falls back to another ID: a missing or
 * self-referencing ID is reported instead of silently using the logged-in user.
 */
export function resolveTarget(
  params: {userId?: unknown; nickname?: unknown} | undefined,
  currentUserId?: string | null,
  options: {allowSelf?: boolean} = {},
): TargetResolution {
  if (!params || params.userId === undefined || params.userId === null || params.userId === '') {
    return {ok: false, reason: 'missing'};
  }
  if (!isValidUserId(params.userId)) {
    return {ok: false, reason: 'invalid'};
  }
  if (!options.allowSelf && currentUserId && params.userId.toLowerCase() === currentUserId.toLowerCase()) {
    return {ok: false, reason: 'self'};
  }
  return {
    ok: true,
    target: {
      userId: params.userId,
      nickname: typeof params.nickname === 'string' ? params.nickname : undefined,
    },
  };
}

export function describeTargetError(reason: 'missing' | 'invalid' | 'self'): string {
  switch (reason) {
    case 'missing':
      return 'This profile link is incomplete. Go back and select the person again.';
    case 'invalid':
      return 'This profile could not be identified. Go back and try again.';
    default:
      return 'You cannot perform this action on your own profile.';
  }
}
