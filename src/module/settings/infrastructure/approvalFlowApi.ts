import apiClient from '@/lib/http/apiClient';
import { toApiError } from '@/lib/http/apiError';

type ApiEnvelope<T> = { data: T };
type ApprovalMode = 'ANY' | 'ALL';

export interface ApprovalLevelRole {
  id: string;
  name: string;
}

export interface ApprovalLevel {
  name: string;
  mode: ApprovalMode;
  minAmount: number;
  roles: ApprovalLevelRole[];
}

export interface ApprovalRule {
  id: string;
  key: string;
  levels: ApprovalLevel[];
  updatedAt?: string;
}

export interface ApprovalRuleStep {
  step: { key: string; feature: string; label: string; supportsAmount: boolean; enabled?: boolean };
  rule: ApprovalRule;
}

export interface ApprovalRoleOption {
  id: string;
  name: string;
  description: string;
  isDefault: boolean;
}

export interface ApprovalLevelInput {
  name: string;
  mode: ApprovalMode;
  minAmount: number;
  roles: string[];
}

export interface UpdateApprovalRuleInput {
  levels: ApprovalLevelInput[];
  enabled?: boolean;
}

const APPROVAL_RULES = '/v1/approval-rules';

const call = async <T>(request: () => Promise<{ data: ApiEnvelope<T> }>): Promise<T> => {
  try {
    return (await request()).data.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const fetchApprovalRules = () =>
  call(() => apiClient.get<ApiEnvelope<ApprovalRuleStep[]>>(APPROVAL_RULES));

export const fetchApprovalRoles = () =>
  call(() => apiClient.get<ApiEnvelope<ApprovalRoleOption[]>>(`${APPROVAL_RULES}/roles`));

export const updateApprovalRule = (key: string, input: UpdateApprovalRuleInput) =>
  call(() => apiClient.put<ApiEnvelope<ApprovalRule>>(`${APPROVAL_RULES}/${key}`, input));
