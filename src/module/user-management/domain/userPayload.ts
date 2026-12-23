import { sameRoleIds } from './userRules';
import type { ManagedUser, UpdateUserInput, UserSource } from './userTypes';

interface EditDraft {
  source: UserSource;
  proappsUserId: string;
  name: string;
  email: string;
  isActive: boolean;
  roleIds: string[];
  resetPassword: boolean;
  password: string;
}

export const toUpdateUserInput = (user: ManagedUser, draft: EditDraft): UpdateUserInput => {
  const { source, proappsUserId, name, email, isActive, roleIds, resetPassword, password } = draft;
  const changedLink =
    source === 'proapps' && (!user.proappsLinked || proappsUserId !== user.externalUserId);
  return {
    ...(source === 'proapps'
      ? changedLink
        ? { source, proappsUserId }
        : {}
      : user.proappsLinked
        ? { source, name: name.trim(), email: email.trim() }
        : {
            ...(name !== user.name && { name: name.trim() }),
            ...(email !== user.email && { email: email.trim() }),
          }),
    ...(isActive !== user.isActive && { isActive }),
    ...(!sameRoleIds(roleIds, user.accessRoleIds) && { accessRoleIds: roleIds }),
    ...(source === 'manual' && resetPassword && password !== '' && { password }),
  };
};
