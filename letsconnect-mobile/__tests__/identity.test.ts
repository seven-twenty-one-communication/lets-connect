import {describeTargetError, isValidUserId, resolveTarget} from '../src/utils/identity';

const ME = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

describe('isValidUserId', () => {
  it('accepts UUIDs only', () => {
    expect(isValidUserId(OTHER)).toBe(true);
    expect(isValidUserId('0')).toBe(false);
    expect(isValidUserId(3)).toBe(false);
    expect(isValidUserId(undefined)).toBe(false);
  });
});

describe('resolveTarget', () => {
  it('returns the selected person, never the logged-in user', () => {
    const result = resolveTarget({userId: OTHER, nickname: 'Asha'}, ME);
    expect(result).toEqual({ok: true, target: {userId: OTHER, nickname: 'Asha'}});
  });

  it('reports missing ids instead of falling back', () => {
    expect(resolveTarget(undefined, ME)).toEqual({ok: false, reason: 'missing'});
    expect(resolveTarget({userId: ''}, ME)).toEqual({ok: false, reason: 'missing'});
  });

  it('rejects invalid and array-index style ids', () => {
    expect(resolveTarget({userId: '2'}, ME)).toEqual({ok: false, reason: 'invalid'});
  });

  it('rejects self targets unless allowed', () => {
    expect(resolveTarget({userId: ME}, ME)).toEqual({ok: false, reason: 'self'});
    expect(resolveTarget({userId: ME}, ME, {allowSelf: true}).ok).toBe(true);
  });

  it('has a message for each failure', () => {
    expect(describeTargetError('missing')).toBeTruthy();
    expect(describeTargetError('self')).toBeTruthy();
  });
});
