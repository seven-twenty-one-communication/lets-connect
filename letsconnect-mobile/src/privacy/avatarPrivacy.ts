export type PhotoVisibilityInput = {
  /** Device-level "hide photos" preference chosen by the viewer. */
  hidePhotosOnDevice?: boolean;
  /** Set when the API reports that the owner hides their photo from others. */
  hiddenByOwner?: boolean;
};

export function sanitizePhotoUrl(url: unknown): string | undefined {
  if (typeof url !== 'string') {
    return undefined;
  }
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : undefined;
}

/**
 * Returns the URL that may be rendered, or undefined when the fallback avatar
 * must be shown. A hidden photo never produces a URL.
 */
export function resolvePhotoUri(url: unknown, visibility: PhotoVisibilityInput = {}): string | undefined {
  if (visibility.hidePhotosOnDevice || visibility.hiddenByOwner) {
    return undefined;
  }
  return sanitizePhotoUrl(url);
}

export function avatarInitial(nickname?: string | null): string {
  const first = (nickname ?? '').trim().charAt(0);
  return first ? first.toUpperCase() : 'C';
}
