import { consumePostLoginPath, rememberPostLoginPath } from './postLoginRedirect';

const POST_LOGIN_PATH_KEY = 'jurnal.post-login-path';

describe('post-login redirect', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('remembers the current app path, query, and fragment for this tab', () => {
    window.history.replaceState({}, '', '/finance/cost/expense-123?tab=approval#history');

    rememberPostLoginPath();

    expect(window.sessionStorage.getItem(POST_LOGIN_PATH_KEY)).toBe(
      '/finance/cost/expense-123?tab=approval#history'
    );
  });

  it('consumes the saved route once', () => {
    window.sessionStorage.setItem(POST_LOGIN_PATH_KEY, '/finance/cost/expense-123');

    expect(consumePostLoginPath()).toBe('/finance/cost/expense-123');
    expect(consumePostLoginPath()).toBeNull();
  });

  it.each([
    'https://example.com/private',
    '//example.com/private',
    '/login',
    '/callback?code=abc',
    '/redirect?id_site=42',
  ])('rejects unsafe or authentication destination %s', (path) => {
    window.sessionStorage.setItem(POST_LOGIN_PATH_KEY, path);

    expect(consumePostLoginPath()).toBeNull();
  });

  it('does not replace the destination while already on an authentication page', () => {
    window.sessionStorage.setItem(POST_LOGIN_PATH_KEY, '/finance/cost/expense-123');
    window.history.replaceState({}, '', '/login');

    rememberPostLoginPath();

    expect(window.sessionStorage.getItem(POST_LOGIN_PATH_KEY)).toBe('/finance/cost/expense-123');
  });
});
