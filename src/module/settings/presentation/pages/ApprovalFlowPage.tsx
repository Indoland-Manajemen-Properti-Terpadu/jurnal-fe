import { Alert, Button, Stack, Text } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { describeApiError } from '@/lib/http/apiError';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import {
  useApprovalFlowRights,
  useApprovalRoles,
  useApprovalRules,
} from '@/module/settings/presentation/hooks/useApprovalFlow';
import ApprovalRuleEditor from './ApprovalRuleEditor';

const FEATURES = ['PURCHASE', 'ASSET', 'STOCK', 'EXPENSE', 'PETTY_CASH'];

export default function ApprovalFlowPage() {
  const { t, currentLanguage } = useTranslation('settings');
  const rightsQuery = useApprovalFlowRights();
  const canRead = rightsQuery.rights.read;
  const rules = useApprovalRules(canRead);
  const roles = useApprovalRoles(canRead);
  const loading = rightsQuery.isLoading || (canRead && (rules.isLoading || roles.isLoading));
  const failed = rightsQuery.isError || rules.isError || roles.isError;
  const retry = () => Promise.all([rightsQuery.refetch(), rules.refetch(), roles.refetch()]);
  const describe = (error: unknown) =>
    describeApiError(error, currentLanguage, {
      rejected: t('approvalFlow.errors.rejected'),
      forbidden: t('approvalFlow.errors.forbidden'),
      validation: t('approvalFlow.errors.validation'),
      unauthorized: t('approvalFlow.errors.forbidden'),
      notFound: t('approvalFlow.errors.notFound'),
      network: t('approvalFlow.errors.network'),
      generic: t('approvalFlow.errors.generic'),
    });
  const errorMessage = failed ? describe(rightsQuery.error ?? rules.error ?? roles.error) : '';
  const availableRules = rules.data ?? [];

  return (
    <SettingsLayout
      title={t('approvalFlow.title')}
      description={t('approvalFlow.description')}
      action={
        <Button
          variant="default"
          leftSection={<IconRefresh size={16} />}
          loading={loading}
          onClick={retry}
        >
          {t('common.refresh')}
        </Button>
      }
    >
      {loading ? (
        <Text c="dimmed">{t('approvalFlow.loading')}</Text>
      ) : !canRead ? (
        <Alert color="red" title={t('approvalFlow.errors.forbidden')} />
      ) : failed ? (
        <Alert color="red" title={errorMessage}>
          <Button variant="light" mt="sm" onClick={retry}>
            {t('common.refresh')}
          </Button>
        </Alert>
      ) : availableRules.length === 0 ? (
        <Alert color="orange" title={t('approvalFlow.missingRules')} />
      ) : (
        <Stack gap="xl">
          {FEATURES.map((feature) => {
            const featureRules = availableRules.filter((item) => item.step.feature === feature);
            if (featureRules.length === 0) return null;
            return (
              <Stack key={feature} gap="sm">
                <Text fw={700} size="sm" c="dimmed" tt="uppercase">
                  {t(`approvalFlow.groups.${feature}`)}
                </Text>
                {featureRules.map((item) => (
                  <ApprovalRuleEditor
                    key={item.step.key}
                    item={item}
                    roles={roles.data ?? []}
                    canUpdate={rightsQuery.rights.update}
                  />
                ))}
              </Stack>
            );
          })}
        </Stack>
      )}
    </SettingsLayout>
  );
}
