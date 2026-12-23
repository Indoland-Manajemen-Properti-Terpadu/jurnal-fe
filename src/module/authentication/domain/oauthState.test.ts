import { beforeEach, describe, expect, it, vi } from 'vitest';
import { consumeOAuthState, createOAuthState, oauthAuthorizeUrl } from './oauthState';

describe('OAuth browser state', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.useRealTimers();
  });

  it('accepts a matching state once and rejects replay', () => {
    const state = createOAuthState();
    expect(consumeOAuthState(state)).toBe(true);
    expect(consumeOAuthState(state)).toBe(false);
  });

  it('rejects a different or expired state', () => {
    const state = createOAuthState();
    expect(consumeOAuthState(`${state}-wrong`)).toBe(false);
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-22T10:00:00Z'));
    const expired = createOAuthState();
    vi.setSystemTime(new Date('2026-12-22T10:11:00Z'));
    expect(consumeOAuthState(expired)).toBe(false);
  });

  it('rejects an OAuth callback on another frontend origin', () => {
    expect(() =>
      oauthAuthorizeUrl(
        {
          providerUrl: 'https://proapps.example',
          clientId: 'client',
          redirectUri: 'https://other.example/callback',
        },
        '42',
        'nonce',
        'https://jurnal.example'
      )
    ).toThrow();
  });

  it('builds the configured authorization request', () => {
    const url = new URL(
      oauthAuthorizeUrl(
        {
          providerUrl: 'https://proapps.example',
          clientId: 'client',
          redirectUri: 'https://jurnal.example/callback',
        },
        '42',
        'nonce',
        'https://jurnal.example'
      )
    );
    expect(url.pathname).toBe('/oauth/authorize');
    expect(url.searchParams.get('id_site')).toBe('42');
    expect(url.searchParams.get('state')).toBe('nonce');
    expect(url.searchParams.get('scope')).toBe('');
  });
});
