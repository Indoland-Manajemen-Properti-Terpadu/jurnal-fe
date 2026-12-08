import apiClient from '@/lib/http/apiClient';

type DecisionRowDto = { canDecide?: boolean | null; status?: string | null };
type DecisionPageDto = { data?: { data?: DecisionRowDto[]; totalPages?: number } };

/** The most reports the count asks for; a site rarely has more waiting at once. */
export const DECISION_LIMIT = 100;

/** Pending write-off reports the signed-in user can decide (`canDecide`). */
export const fetchAssetDecisionCount = async (isSuperAdmin = false): Promise<number> => {
  let total = 0;
  for (let page = 1; page <= 100; page += 1) {
    const { data } = await apiClient.get<DecisionPageDto>('/v1/asset-reports', {
      params: { page, limit: DECISION_LIMIT, status: 'PENDING_APPROVAL' },
      adapter: 'fetch',
      fetchOptions: { cache: 'no-store' },
    });
    const rows = data.data?.data ?? [];
    total += rows.filter((row) => isSuperAdmin || row.canDecide === true).length;
    if (page >= (data.data?.totalPages ?? 1) || rows.length === 0 || total > 99) break;
  }
  return total;
};
