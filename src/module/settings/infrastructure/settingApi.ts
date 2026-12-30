import apiClient from '@/lib/http/apiClient';
import { API_SETTINGS } from '@/lib/http/endpoints';
import type { NumberFormatTypeInfo } from '@/module/settings/domain/numberFormatTypes';
import type {
  GeneralSetting,
  UpdateGeneralSettingPayload,
  AccountMappingItem,
  AccountMappingsByGroup,
  NumberFormat,
  CreateNumberFormatPayload,
  UpdateNumberFormatPayload,
  PaymentMethod,
  CreatePaymentMethodPayload,
  UpdatePaymentMethodPayload,
  Tax,
  CreateTaxPayload,
  UpdateTaxPayload,
  Tag,
  TagListParams,
} from '@/module/settings/domain/settingTypes';

type ApiEnvelope<T> = {
  code: number;
  message: string;
  data: T;
};

/* =========================================================================
 * GENERAL SETTINGS
 * ========================================================================= */

export const fetchGeneralSettings = async (): Promise<GeneralSetting> => {
  const { data } = await apiClient.get<ApiEnvelope<GeneralSetting>>(
    API_SETTINGS.GET_GENERAL_SETTINGS
  );
  return data.data;
};

export const updateGeneralSettings = async (
  payload: UpdateGeneralSettingPayload
): Promise<GeneralSetting> => {
  const { data } = await apiClient.put<ApiEnvelope<GeneralSetting>>(
    API_SETTINGS.PUT_GENERAL_SETTINGS,
    payload
  );
  return data.data;
};

/* =========================================================================
 * ACCOUNT MAPPINGS
 * ========================================================================= */

export const fetchAccountMappings = async (): Promise<AccountMappingsByGroup> => {
  const { data } = await apiClient.get<ApiEnvelope<AccountMappingsByGroup>>(
    API_SETTINGS.GET_ACCOUNT_MAPPINGS
  );
  return data.data || {};
};

export const seedAccountMappings = async (): Promise<void> => {
  await apiClient.post(API_SETTINGS.POST_SEED_ACCOUNT_MAPPINGS);
};

export const updateAccountMapping = async (
  id: string,
  accountId: string | null
): Promise<AccountMappingItem> => {
  const { data } = await apiClient.put<ApiEnvelope<AccountMappingItem>>(
    API_SETTINGS.PUT_ACCOUNT_MAPPING(id),
    { account: accountId }
  );
  return data.data;
};

export const updateAccountMappingBatch = async (
  mappings: Array<{ id: string; account: string | null }>
): Promise<AccountMappingItem[]> => {
  const { data } = await apiClient.put<ApiEnvelope<AccountMappingItem[]>>(
    API_SETTINGS.PUT_ACCOUNT_MAPPING_BATCH,
    { mappings }
  );
  return data.data;
};

/* =========================================================================
 * NUMBER FORMATS
 * ========================================================================= */

export const fetchNumberFormats = async (): Promise<NumberFormat[]> => {
  const { data } = await apiClient.get<ApiEnvelope<NumberFormat[]>>(
    API_SETTINGS.GET_NUMBER_FORMATS
  );
  return Array.isArray(data.data) ? data.data : [];
};

/** The document types that can be numbered, with their default number and the format the site set. */
export const fetchNumberFormatTypes = async (): Promise<NumberFormatTypeInfo[]> => {
  const { data } = await apiClient.get<ApiEnvelope<NumberFormatTypeInfo[]>>(
    API_SETTINGS.GET_NUMBER_FORMAT_TYPES
  );
  return Array.isArray(data.data) ? data.data : [];
};

export const createNumberFormat = async (
  payload: CreateNumberFormatPayload
): Promise<NumberFormat> => {
  const { data } = await apiClient.post<ApiEnvelope<NumberFormat>>(
    API_SETTINGS.POST_NUMBER_FORMAT,
    payload
  );
  return data.data;
};

export const updateNumberFormat = async (
  id: string,
  payload: UpdateNumberFormatPayload
): Promise<NumberFormat> => {
  const { data } = await apiClient.put<ApiEnvelope<NumberFormat>>(
    API_SETTINGS.PUT_NUMBER_FORMAT(id),
    payload
  );
  return data.data;
};

export const deleteNumberFormat = async (id: string): Promise<void> => {
  await apiClient.delete(API_SETTINGS.DELETE_NUMBER_FORMAT(id));
};

/* =========================================================================
 * PAYMENT METHODS
 * ========================================================================= */

export const fetchPaymentMethods = async (page = 1): Promise<PaymentMethod[]> => {
  const { data } = await apiClient.get<ApiEnvelope<{ data: PaymentMethod[] } | PaymentMethod[]>>(
    `${API_SETTINGS.GET_PAYMENT_METHODS}?page=${page}`
  );
  if (Array.isArray(data.data)) {
    return data.data;
  }
  return data.data?.data || [];
};

export const createPaymentMethod = async (
  payload: CreatePaymentMethodPayload
): Promise<PaymentMethod> => {
  const { data } = await apiClient.post<ApiEnvelope<PaymentMethod>>(
    API_SETTINGS.POST_PAYMENT_METHOD,
    payload
  );
  return data.data;
};

export const updatePaymentMethod = async (
  id: string,
  payload: UpdatePaymentMethodPayload
): Promise<PaymentMethod> => {
  const { data } = await apiClient.put<ApiEnvelope<PaymentMethod>>(
    API_SETTINGS.PUT_PAYMENT_METHOD(id),
    payload
  );
  return data.data;
};

export const deletePaymentMethod = async (id: string): Promise<void> => {
  await apiClient.delete(API_SETTINGS.DELETE_PAYMENT_METHOD(id));
};

/* =========================================================================
 * TAXES
 * ========================================================================= */

export const fetchTaxes = async (): Promise<Tax[]> => {
  const { data } = await apiClient.get<ApiEnvelope<{ data: Tax[] } | Tax[]>>(
    API_SETTINGS.GET_TAXES,
    { params: { page: 1, limit: 100 } }
  );
  if (Array.isArray(data.data)) {
    return data.data;
  }
  return data.data?.data || [];
};

export const createTax = async (payload: CreateTaxPayload): Promise<Tax> => {
  const { data } = await apiClient.post<ApiEnvelope<Tax>>(API_SETTINGS.POST_TAX, payload);
  return data.data;
};

export const updateTax = async (id: string, payload: UpdateTaxPayload): Promise<Tax> => {
  const { data } = await apiClient.put<ApiEnvelope<Tax>>(API_SETTINGS.PUT_TAX(id), payload);
  return data.data;
};

export const deleteTax = async (id: string): Promise<void> => {
  await apiClient.delete(API_SETTINGS.DELETE_TAX(id));
};

/* =========================================================================
 * TAGS
 * ========================================================================= */

/** Every tag, read page by page: the service returns ten at a time unless asked for more. */
export const fetchTags = async (params?: TagListParams): Promise<Tag[]> => {
  type TagPage = { data: Tag[]; pagination?: { totalPages?: number } };
  const readPage = async (page: number): Promise<TagPage> => {
    const query = new URLSearchParams({ page: String(page), limit: '100' });
    if (params?.search) query.append('search', params.search);
    const { data } = await apiClient.get<ApiEnvelope<TagPage | Tag[]>>(
      `${API_SETTINGS.GET_TAGS}?${query.toString()}`
    );
    return Array.isArray(data.data) ? { data: data.data } : data.data;
  };
  const first = await readPage(1);
  const rest = await Promise.all(
    Array.from({ length: Math.max((first?.pagination?.totalPages ?? 1) - 1, 0) }, (_, i) =>
      readPage(i + 2)
    )
  );
  return [first, ...rest].flatMap((page) => page?.data ?? []);
};

export const createTag = async (payload: { name: string; color?: string }): Promise<Tag> => {
  const { data } = await apiClient.post<ApiEnvelope<Tag>>(API_SETTINGS.POST_TAG, payload);
  return data.data;
};

export const updateTag = async (
  id: string,
  payload: { name: string; color?: string }
): Promise<Tag> => {
  const { data } = await apiClient.put<ApiEnvelope<Tag>>(API_SETTINGS.PUT_TAG(id), payload);
  return data.data;
};

export const deleteTag = async (id: string): Promise<void> => {
  await apiClient.delete(API_SETTINGS.DELETE_TAG(id));
};
