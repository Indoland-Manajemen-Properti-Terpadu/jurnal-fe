import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import { API_ACCOUNT } from '@/lib/http/endpoints';
import { fetchSimpleAccounts } from './draftBalanceApi';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn(), post: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('fetchSimpleAccounts', () => {
  it('asks for petty cash accounts too, they can carry an opening balance', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { data: [] } });
    await fetchSimpleAccounts();
    expect(apiClient.get).toHaveBeenCalledWith(API_ACCOUNT.GET_SIMPLE_ACCOUNTS, {
      params: { includePettyCashAccount: true },
    });
  });
});
