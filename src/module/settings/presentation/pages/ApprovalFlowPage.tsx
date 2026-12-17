import { useCallback, useState } from 'react';
import { Alert, Box, Button, Group, Paper, Stack, Text, TextInput, Tabs } from '@mantine/core';
import {
  IconBooks,
  IconBuilding,
  IconChartBar,
  IconCoins,
  IconPackage,
  IconReceipt,
  IconRefresh,
  IconSearch,
  IconShoppingCart,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { UnsavedChangesGuard } from '@/components/UnsavedChangesGuard';
import { describeApiError } from '@/lib/http/apiError';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import {
  useApprovalFlowRights,
  useApprovalRoles,
  useApprovalRules,
} from '@/module/settings/presentation/hooks/useApprovalFlow';
import ApprovalRuleEditor from './ApprovalRuleEditor';
import classes from './ApprovalFlowPage.module.css';

const FEATURES = ['SALES', 'BUDGET', 'PURCHASE', 'ASSET', 'STOCK', 'EXPENSE', 'PETTY_CASH'];
const categoryIcons = {
  all: IconBooks,
  SALES: IconReceipt,
  BUDGET: IconChartBar,
  PURCHASE: IconShoppingCart,
  ASSET: IconBuilding,
  STOCK: IconPackage,
  EXPENSE: IconReceipt,
  PETTY_CASH: IconCoins,
} as const;

export default function ApprovalFlowPage() {
  const { t, currentLanguage } = useTranslation('settings');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(() => new Set());
  const onDirtyChange = useCallback((key: string, dirty: boolean) => {
    setDirtyKeys((current) => {
      if (current.has(key) === dirty) return current;
      const next = new Set(current);
      if (dirty) {
        next.add(key);
      } else {
        next.delete(key);
      }
      return next;
    });
  }, []);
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
  const query = search.trim().toLocaleLowerCase(currentLanguage === 'id' ? 'id-ID' : 'en-US');
  const visibleRules = availableRules.filter((item) => {
    if (category !== 'all' && item.step.feature !== category) return false;
    if (!query) return true;
    const terms = [
      t(`approvalFlow.groups.${item.step.feature}`, { defaultValue: item.step.feature }),
      item.step.label,
      ...item.rule.levels.flatMap((level) => [level.name, ...level.roles.map((role) => role.name)]),
    ];
    return terms.some((term) =>
      term.toLocaleLowerCase(currentLanguage === 'id' ? 'id-ID' : 'en-US').includes(query)
    );
  });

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
      <UnsavedChangesGuard
        when={() => dirtyKeys.size > 0}
        title={t('approvalFlow.leave.title')}
        body={t('approvalFlow.leave.body')}
        leaveLabel={t('approvalFlow.leave.confirm')}
        stayLabel={t('approvalFlow.leave.stay')}
      />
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
        <Paper withBorder radius="lg" p={0} bg="white" className={classes.catalog}>
          <Tabs
            value={category}
            onChange={(value) => setCategory(value ?? 'all')}
            color="primary"
            variant="pills"
            radius="md"
          >
            <Tabs.List px="lg" py="sm" style={{ flexWrap: 'wrap' }}>
              {['all', ...new Set(availableRules.map((item) => item.step.feature))].map(
                (feature) => {
                  const CategoryIcon =
                    categoryIcons[feature as keyof typeof categoryIcons] ?? IconBooks;
                  const count =
                    feature === 'all'
                      ? availableRules.length
                      : availableRules.filter((item) => item.step.feature === feature).length;
                  const label =
                    feature === 'all'
                      ? t('approvalFlow.allCategories')
                      : t(`approvalFlow.groups.${feature}`, { defaultValue: feature });
                  return (
                    <Tabs.Tab
                      key={feature}
                      value={feature}
                      leftSection={<CategoryIcon size={16} />}
                    >
                      {label} ({count})
                    </Tabs.Tab>
                  );
                }
              )}
            </Tabs.List>
          </Tabs>
          <Box bg="var(--jurnal-color-table-header)" px="lg" py="sm" className={classes.searchRow}>
            <TextInput
              aria-label={t('approvalFlow.search')}
              placeholder={t('approvalFlow.searchPlaceholder')}
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              className={classes.searchInput}
            />
          </Box>
          <Stack gap="lg" className={classes.sections}>
            {visibleRules.length === 0 && (
              <Text c="dimmed" ta="center">
                {t('approvalFlow.noSearchResults')}
              </Text>
            )}
            {[...new Set([...FEATURES, ...availableRules.map((item) => item.step.feature)])].map(
              (feature) => {
                const featureRules = availableRules.filter((item) => item.step.feature === feature);
                if (featureRules.length === 0) return null;
                const shown = visibleRules.filter((item) => item.step.feature === feature);
                return (
                  <Stack key={feature} gap="sm" display={shown.length === 0 ? 'none' : undefined}>
                    {category === 'all' && (
                      <Group>
                        <Text fw={700} size="sm" c="dimmed" tt="uppercase">
                          {t(`approvalFlow.groups.${feature}`, { defaultValue: feature })}
                        </Text>
                      </Group>
                    )}
                    {featureRules.map((item) => (
                      <Box key={item.step.key} display={shown.includes(item) ? undefined : 'none'}>
                        <ApprovalRuleEditor
                          item={item}
                          roles={roles.data ?? []}
                          canUpdate={rightsQuery.rights.update}
                          onDirtyChange={onDirtyChange}
                        />
                      </Box>
                    ))}
                  </Stack>
                );
              }
            )}
          </Stack>
        </Paper>
      )}
    </SettingsLayout>
  );
}
