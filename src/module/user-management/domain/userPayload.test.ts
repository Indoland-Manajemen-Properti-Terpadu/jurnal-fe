import { describe, expect, it } from 'vitest';
import { toUpdateUserInput } from './userPayload';
import type { ManagedUser } from './userTypes';

const user: ManagedUser = {
  id: 'user-1',
  name: 'Sari',
  email: 'sari@example.com',
  isActive: true,
  accessRoleIds: ['role-1'],
  legacyRole: 'user',
  createdAt: '',
};
const draft = {
  source: 'manual' as const,
  proappsUserId: '',
  name: 'Sari',
  email: 'sari@example.com',
  isActive: true,
  roleIds: ['role-1'],
  resetPassword: false,
  password: '',
};

describe('user source payload', () => {
  it('links a ProApps user without manual identity or password', () => {
    expect(toUpdateUserInput(user, { ...draft, source: 'proapps', proappsUserId: '42' })).toEqual({
      source: 'proapps',
      proappsUserId: '42',
    });
  });

  it('unlinks with the manual identity and keeps the role', () => {
    expect(
      toUpdateUserInput({ ...user, proappsLinked: true, externalUserId: '42' }, draft)
    ).toEqual({ source: 'manual', name: 'Sari', email: 'sari@example.com' });
  });

  it('updates roles without rechecking an unchanged ProApps link', () => {
    expect(
      toUpdateUserInput(
        { ...user, proappsLinked: true, externalUserId: '42' },
        {
          ...draft,
          source: 'proapps',
          proappsUserId: '42',
          roleIds: ['role-2'],
        }
      )
    ).toEqual({ accessRoleIds: ['role-2'] });
  });
});
