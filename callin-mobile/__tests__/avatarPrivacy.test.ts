import {avatarInitial, resolvePhotoUri, sanitizePhotoUrl} from '../src/privacy/avatarPrivacy';

const URL = 'https://example.com/a.jpg';

describe('resolvePhotoUri', () => {
  it('returns the url when visible', () => {
    expect(resolvePhotoUri(URL)).toBe(URL);
  });

  it('never returns a url when hidden on device', () => {
    expect(resolvePhotoUri(URL, {hidePhotosOnDevice: true})).toBeUndefined();
  });

  it('never returns a url when hidden by owner', () => {
    expect(resolvePhotoUri(URL, {hiddenByOwner: true})).toBeUndefined();
  });

  it('rejects non-http schemes and non-strings', () => {
    expect(sanitizePhotoUrl('file:///x.jpg')).toBeUndefined();
    expect(sanitizePhotoUrl(null)).toBeUndefined();
  });
});

describe('avatarInitial', () => {
  it('uses the first letter or a default', () => {
    expect(avatarInitial(' asha')).toBe('A');
    expect(avatarInitial('')).toBe('C');
    expect(avatarInitial(undefined)).toBe('C');
  });
});
