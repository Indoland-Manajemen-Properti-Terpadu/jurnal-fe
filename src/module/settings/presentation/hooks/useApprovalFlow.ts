import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { useTranslation } from '@/i18n';
import type { UpdateApprovalRuleInput } from '@/module/settings/infrastructure/approvalFlowApi';
import {
  fetchApprovalRoles,
  fetchApprovalRules,
  updateApprovalRule,
} from '@/module/settings/infrastructure/approvalFlowApi';
import { fetchMenuRights, type MenuRights } from '@/module/settings/infrastructure/myRightsApi';
import { settingKeys } from '@/module/settings/presentation/hooks/settingKeys';

const APPROVAL_FLOW_MENU = 'JP-SETT-AF';
const NO_RIGHTS: MenuRights = { create: false, read: false, update: false, delete: false };

export const useApprovalFlowRights = () => {
  const query = useQuery({
    queryKey: [...settingKeys.all, 'rights', APPROVAL_FLOW_MENU],
    queryFn: () => fetchMenuRights(APPROVAL_FLOW_MENU),
    staleTime: 60_000,
  });
  return { ...query, rights: query.data ?? NO_RIGHTS };
};

export const useApprovalRules = (enabled: boolean) =>
  useQuery({
    queryKey: settingKeys.approvalFlow(),
    queryFn: fetchApprovalRules,
    enabled,
  });

export const useApprovalRoles = (enabled: boolean) =>
  useQuery({
    queryKey: [...settingKeys.approvalFlow(), 'roles'],
    queryFn: fetchApprovalRoles,
    enabled,
  });

export const useSaveApprovalRule = () => {
  const { t } = useTranslation('settings');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { key: string } & UpdateApprovalRuleInput) => {
      const { key, ...rule } = input;
      return updateApprovalRule(key, rule);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingKeys.approvalFlow() });
      notifications.show({
        color: 'teal',
        title: t('notify.success'),
        message: t('approvalFlow.saved'),
      });
    },
  });
};
