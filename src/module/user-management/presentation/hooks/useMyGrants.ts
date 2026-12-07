import { useQuery } from '@tanstack/react-query';
import { useAuthQueryScope } from '@/lib/http/useAuthQueryScope';
import {
  mayDo,
  type MyGrants,
  ROLE_MENU_ID,
  USER_MENU_ID,
} from '@/module/user-management/domain/grantRules';
import type { PermissionType } from '@/module/user-management/domain/rolePermissions';
import { fetchMyGrants, fetchMyId } from '@/module/user-management/infrastructure/myPermissionsApi';
import { retryTransient } from './queryRetry';
import { userManagementKeys } from './userManagementKeys';

const NO_GRANTS: MyGrants = { isSuperAdmin: false, permissions: [] };

export const useMyId = () => {
  const subject = useAuthQueryScope();
  return useQuery<string, Error>({
    queryKey: userManagementKeys.myId(subject),
    queryFn: fetchMyId,
    enabled: subject !== 'anonymous',
  });
};

/** What the signed-in user may do here. Until it loads (or if it fails) nothing is allowed. */
export const useMyGrants = () => {
  const subject = useAuthQueryScope();
  const query = useQuery<MyGrants, Error>({
    queryKey: userManagementKeys.myGrants(subject),
    queryFn: fetchMyGrants,
    enabled: subject !== 'anonymous',
    retry: retryTransient,
    staleTime: 60 * 1000,
  });
  const grants = query.data ?? NO_GRANTS;

  return {
    grants,
    isLoading: query.isLoading,
    isError: query.isError,
    /** True once the rights are known; callers that only hide things should not hide before that. */
    isReady: query.isSuccess,
    canRead: (menuId: string) => mayDo(grants, menuId, 'read'),
    /** Any right on any menu, e.g. `can('JP-GL', 'delete')`. */
    can: (menuId: string, type: PermissionType) => mayDo(grants, menuId, type),
    canUsers: (type: PermissionType) => mayDo(grants, USER_MENU_ID, type),
    canRoles: (type: PermissionType) => mayDo(grants, ROLE_MENU_ID, type),
  };
};
