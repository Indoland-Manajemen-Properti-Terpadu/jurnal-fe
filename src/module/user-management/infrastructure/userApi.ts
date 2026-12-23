import apiClient from '@/lib/http/apiClient';
import { API_USERS } from '@/lib/http/endpoints';
import type {
  CreateUserInput,
  ManagedUser,
  UpdateUserInput,
  UserList,
  UserListParams,
  ProappsUserOption,
} from '@/module/user-management/domain/userTypes';
import type { PaginatedDto, UserDto } from './dto';
import { toManagedUser, toPaginated } from './mappers';

// The default client rejects on an HTTP error, so the queries report `isError`.

export const fetchUsers = async (params: Partial<UserListParams> = {}): Promise<UserList> => {
  const response = await apiClient.get<PaginatedDto<UserDto>>(API_USERS.GET_ALL_USER, {
    params: { ...params, sortBy: 'createdAt:desc' },
  });
  return toPaginated(response.data, toManagedUser);
};

export const fetchProappsUsers = async (search: string): Promise<ProappsUserOption[]> => {
  const response = await apiClient.get<{
    data: { results: ProappsUserOption[] };
  }>(API_USERS.GET_PROAPPS_USERS, { params: { search, page: 1, limit: 30 } });
  return response.data.data.results;
};

export const createUser = async (input: CreateUserInput): Promise<ManagedUser> => {
  const { accessRoleIds } = input;
  const sourceFields =
    input.source === 'proapps'
      ? { source: 'proapps', proapps_user_id: input.proappsUserId }
      : { source: 'manual', name: input.name, email: input.email, password: input.password };
  const response = await apiClient.post<UserDto>(API_USERS.GET_ALL_USER, {
    ...sourceFields,
    accessRole: accessRoleIds,
  });
  return toManagedUser(response.data);
};

export const updateUser = async (id: string, input: UpdateUserInput): Promise<ManagedUser> => {
  const { accessRoleIds, proappsUserId, ...rest } = input;
  const sourceFields =
    input.source === 'proapps' ? { ...rest, proapps_user_id: proappsUserId } : rest;
  const body =
    accessRoleIds === undefined ? sourceFields : { ...sourceFields, accessRole: accessRoleIds };
  return toManagedUser((await apiClient.patch<UserDto>(API_USERS.USER(id), body)).data);
};
