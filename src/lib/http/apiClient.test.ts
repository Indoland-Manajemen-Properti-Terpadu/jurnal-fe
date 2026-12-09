import type { AxiosAdapter } from 'axios';
import { useAuthStore } from '@/store/useAuthentications';
import apiClient, { setNavigate } from './apiClient';

const POST_LOGIN_PATH_KEY = 'jurnal.post-login-path';

describe('apiClient authentication redirect', () => {
  const navigate = vi.fn();

  beforeEach(() => {
    navigate.mockReset();
    setNavigate(navigate);
    useAuthStore.getState().clearTokens();
    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('saves a protected deep link before sending an expired session to login', async () => {
    window.history.replaceState({}, '', '/finance/cost/expense-123?tab=approval#history');
    const unauthorizedAdapter: AxiosAdapter = (config) =>
      Promise.reject(
        Object.assign(new Error('Unauthorized'), {
          config,
          response: { config, status: 401, statusText: 'Unauthorized', headers: {}, data: {} },
        })
      );

    await expect(
      apiClient.get('/private-resource', { adapter: unauthorizedAdapter })
    ).rejects.toBeDefined();

    expect(window.sessionStorage.getItem(POST_LOGIN_PATH_KEY)).toBe(
      '/finance/cost/expense-123?tab=approval#history'
    );
    expect(navigate).toHaveBeenCalledWith('/login');
  });
});
