import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import { updateUser } from './userApi';

vi.mock('@/lib/http/apiClient', () => ({
  default: { patch: vi.fn() },
}));

describe('updateUser', () => {
  beforeEach(() => {
    vi.mocked(apiClient.patch).mockResolvedValue({ data: { id: 'user-1' } });
  });

  it('keeps status and roles when linking to a ProApps user', async () => {
    await updateUser('user-1', {
      source: 'proapps',
      proappsUserId: '42',
      isActive: false,
      accessRoleIds: ['role-2'],
    });

    expect(apiClient.patch).toHaveBeenCalledWith('/v1/users/user-1', {
      source: 'proapps',
      proapps_user_id: '42',
      isActive: false,
      accessRole: ['role-2'],
    });
  });
});
