import { Fragment, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Group,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  Tabs,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconAlertCircle,
  IconBuilding,
  IconCategory,
  IconClipboardList,
  IconDeviceFloppy,
  IconDots,
  IconPackage,
  IconReceipt,
  IconRefresh,
  IconSearch,
  IconScale,
  IconShoppingCart,
  IconSitemap,
  IconSparkles,
} from '@tabler/icons-react';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import {
  useAccountMappings,
  useSeedAccountMappings,
  useUpdateAccountMappingBatch,
} from '@/module/settings/presentation/hooks/useAccountMappings';
import type { AccountMappingItem } from '@/module/settings/domain/settingTypes';
import { useTranslation } from '@/i18n';
import { useAccountOptions } from '@/module/settings/presentation/hooks/useAccountOptions';
import { filterPettyCashAdvanceAccountOptions } from '@/module/settings/domain/accountOptions';

const GROUPS_WITH_DEDICATED_TABS = new Set(['ar_ap', 'sales', 'purchase', 'inventory', 'fitout']);

const GROUP_LABELS: Record<string, string> = {
  ar_ap: 'mapping.groupArAp',
  sales: 'mapping.groupSales',
  purchase: 'mapping.groupPurchase',
  inventory: 'mapping.groupInventory',
  fitout: 'mapping.groupFitOut',
  other: 'mapping.groupOther',
};

const COLUMNS = 2;

const formatGroupTitle = (groupKey: string) =>
  groupKey.replace(/[_-]+/g, ' ').replace(/\b[a-z]/g, (letter) => letter.toUpperCase());

export default function AccountMappingPage({
  opnameSection,
  opnameCount = 0,
}: Readonly<{
  opnameSection?: (search: string) => React.ReactNode;
  opnameCount?: number;
}>) {
  const { t: st } = useTranslation('settings');
  const { data: mappingsData, isLoading, refetch } = useAccountMappings();
  const seedMutation = useSeedAccountMappings();
  const updateBatchMutation = useUpdateAccountMappingBatch();

  const [activeTab, setActiveTab] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [draftChanges, setDraftChanges] = useState<Record<string, string | null>>({});

  const { accounts, isAccountsLoading } = useAccountOptions(
    (account) => ` (${account.type || account.category?.name || st('mapping.account')})`
  );

  const allItems: AccountMappingItem[] = useMemo(
    () =>
      Object.entries(mappingsData || {}).flatMap(([group, items]) =>
        Array.isArray(items) ? items.map((it) => ({ ...it, group })) : []
      ),
    [mappingsData]
  );

  const tabCounts = useMemo(() => {
    const counts = {
      ar_ap: 0,
      sales: 0,
      purchase: 0,
      inventory: 0,
      fitout: 0,
      other: 0,
    };

    for (const item of allItems) {
      const group = GROUPS_WITH_DEDICATED_TABS.has(item.group)
        ? (item.group as keyof typeof counts)
        : 'other';
      counts[group] += 1;
    }

    return { all: allItems.length, ...counts };
  }, [allItems]);

  const accountOptions = useMemo(() => {
    const map = new Map(accounts.map((opt) => [opt.value, opt]));
    for (const item of allItems) {
      const acc = item.account;
      if (acc?.id && !map.has(acc.id)) {
        map.set(acc.id, {
          value: acc.id,
          label: `${acc.accountNumber ? `${acc.accountNumber} - ` : ''}${acc.name}`,
          disabled: true,
        });
      }
    }
    return Array.from(map.values());
  }, [accounts, allItems]);

  const groupedItems = useMemo(() => {
    const query = search.toLowerCase();
    const groups = new Map<string, AccountMappingItem[]>();
    for (const item of allItems) {
      const matchesTab =
        activeTab === 'all' ||
        item.group === activeTab ||
        (activeTab === 'other' && !GROUPS_WITH_DEDICATED_TABS.has(item.group));
      const matchesSearch =
        item.label.toLowerCase().includes(query) ||
        item.key.toLowerCase().includes(query) ||
        (item.account?.name || '').toLowerCase().includes(query) ||
        (item.account?.accountNumber || '').toLowerCase().includes(query);
      if (matchesTab && matchesSearch) {
        const existing = groups.get(item.group);
        if (existing) existing.push(item);
        else groups.set(item.group, [item]);
      }
    }
    return Array.from(groups.entries());
  }, [allItems, activeTab, search]);

  const draftCount = Object.keys(draftChanges).length;
  const hasDraftChanges = draftCount > 0;

  const handleAccountChange = (mappingId: string, newAccountId: string | null) => {
    setDraftChanges((prev) => ({ ...prev, [mappingId]: newAccountId }));
  };

  const handleSaveBatch = async () => {
    const payload = Object.entries(draftChanges).map(([id, account]) => ({ id, account }));
    if (payload.length === 0) return;
    await updateBatchMutation.mutateAsync(payload);
    setDraftChanges({});
  };

  const handleSeedDefaults = async () => {
    await seedMutation.mutateAsync();
    refetch();
  };

  return (
    <SettingsLayout
      title={st('mapping.title')}
      description={st('mapping.description')}
      action={
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<IconRefresh size={16} />}
            onClick={() => refetch()}
            loading={isLoading}
          >
            {st('common.refresh')}
          </Button>
          {allItems.length === 0 && (
            <Button
              color="indigo"
              leftSection={<IconSparkles size={16} />}
              onClick={handleSeedDefaults}
              loading={seedMutation.isPending}
            >
              {st('mapping.generate')}
            </Button>
          )}
          {hasDraftChanges && (
            <Button
              color="primary"
              leftSection={<IconDeviceFloppy size={16} />}
              onClick={handleSaveBatch}
              loading={updateBatchMutation.isPending}
            >
              {st('mapping.savePrefix')} {draftCount} {st('mapping.saveSuffix')}
            </Button>
          )}
        </Group>
      }
    >
      <Stack gap="lg">
        {hasDraftChanges && (
          <Alert icon={<IconAlertCircle size={16} />} color="orange" radius="md">
            <Group justify="space-between" align="center">
              <Text size="sm">
                {st('mapping.pendingPrefix')} <strong>{draftCount}</strong>{' '}
                {st('mapping.pendingSuffix')}
              </Text>
              <Group gap="xs">
                <Button size="xs" variant="default" onClick={() => setDraftChanges({})}>
                  {st('mapping.discard')}
                </Button>
                <Button
                  size="xs"
                  color="primary"
                  onClick={handleSaveBatch}
                  loading={updateBatchMutation.isPending}
                >
                  {st('mapping.saveNow')}
                </Button>
              </Group>
            </Group>
          </Alert>
        )}

        <Paper withBorder p={0} radius="lg" bg="white" style={{ overflow: 'hidden' }}>
          <Tabs
            value={activeTab}
            onChange={(val) => setActiveTab(val || 'all')}
            color="primary"
            variant="pills"
            radius="md"
          >
            <Tabs.List px="lg" py="sm" style={{ flexWrap: 'wrap' }}>
              <Tabs.Tab value="all" leftSection={<IconCategory size={16} />}>
                {st('mapping.tabAll')} ({tabCounts.all})
              </Tabs.Tab>
              <Tabs.Tab value="ar_ap" leftSection={<IconScale size={16} />}>
                {st('mapping.tabArAp')} ({tabCounts.ar_ap})
              </Tabs.Tab>
              <Tabs.Tab value="sales" leftSection={<IconReceipt size={16} />}>
                {st('mapping.tabSales')} ({tabCounts.sales})
              </Tabs.Tab>
              <Tabs.Tab value="purchase" leftSection={<IconShoppingCart size={16} />}>
                {st('mapping.tabPurchase')} ({tabCounts.purchase})
              </Tabs.Tab>
              <Tabs.Tab value="inventory" leftSection={<IconPackage size={16} />}>
                {st('mapping.tabInventory')} ({tabCounts.inventory})
              </Tabs.Tab>
              <Tabs.Tab value="fitout" leftSection={<IconBuilding size={16} />}>
                {st('mapping.tabFitOut')} ({tabCounts.fitout})
              </Tabs.Tab>
              <Tabs.Tab value="other" leftSection={<IconDots size={16} />}>
                {st('mapping.tabOther')} ({tabCounts.other})
              </Tabs.Tab>
              {opnameSection && (
                <Tabs.Tab value="opname" leftSection={<IconClipboardList size={16} />}>
                  {st('mapping.tabOpname')} ({opnameCount})
                </Tabs.Tab>
              )}
            </Tabs.List>
            <Box
              bg="var(--jurnal-color-table-header)"
              px="lg"
              py="sm"
              style={{ borderBlock: '1px solid var(--mantine-color-gray-2)' }}
            >
              <TextInput
                placeholder={
                  activeTab === 'opname' ? st('mapping.searchOpname') : st('mapping.search')
                }
                leftSection={<IconSearch size={16} />}
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
                w={{ base: '100%', sm: 260 }}
                radius="md"
              />
            </Box>
            <Tabs.Panel value={activeTab} p={0}>
              <Box style={{ display: activeTab === 'opname' ? 'none' : undefined }}>
                <Stack gap="md" p="md">
                  {isLoading ? (
                    <Stack gap="md" py="md">
                      <Skeleton height={40} radius="md" />
                      <Skeleton height={40} radius="md" />
                      <Skeleton height={40} radius="md" />
                    </Stack>
                  ) : groupedItems.length === 0 ? (
                    <Box p="xl" ta="center">
                      <ThemeIcon
                        size={48}
                        radius="xl"
                        color="indigo"
                        variant="light"
                        mx="auto"
                        mb="sm"
                      >
                        <IconSitemap size={24} />
                      </ThemeIcon>
                      <Title order={4} c="dark.8">
                        {st('mapping.emptyTitle')}
                      </Title>
                      <Text size="sm" c="dimmed" mt={4} maw={450} mx="auto">
                        {st('mapping.emptyDescription')}
                      </Text>
                      <Button
                        mt="md"
                        color="indigo"
                        leftSection={<IconSparkles size={16} />}
                        onClick={handleSeedDefaults}
                        loading={seedMutation.isPending}
                      >
                        {st('mapping.generateBuiltIn')}
                      </Button>
                    </Box>
                  ) : (
                    <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
                      <Table.ScrollContainer minWidth={600}>
                        <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
                          <Table.Thead bg="gray.0">
                            <Table.Tr>
                              <Table.Th fz="sm" fw={600} c="dark.8" style={{ width: '45%' }}>
                                {st('mapping.colParameter')}
                              </Table.Th>
                              <Table.Th fz="sm" fw={600} c="dark.8" style={{ width: '55%' }}>
                                {st('mapping.colAccount')}
                              </Table.Th>
                            </Table.Tr>
                          </Table.Thead>
                          <Table.Tbody>
                            {groupedItems.map(([groupKey, items]) => {
                              const labelKey = GROUP_LABELS[groupKey];
                              const groupTitle = labelKey
                                ? st(labelKey)
                                : formatGroupTitle(groupKey);

                              return (
                                <Fragment key={groupKey}>
                                  <Table.Tr bg="var(--mantine-color-gray-0)">
                                    <Table.Td
                                      colSpan={COLUMNS}
                                      py="xs"
                                      px="md"
                                      style={{
                                        borderTop: '1px solid var(--mantine-color-gray-2)',
                                        borderBottom: '1px solid var(--mantine-color-gray-2)',
                                      }}
                                    >
                                      <Text fz="xs" fw={600} c="dark.7">
                                        {groupTitle} ({items.length})
                                      </Text>
                                    </Table.Td>
                                  </Table.Tr>

                                  {items.map((item) => {
                                    const hasDraft = Object.prototype.hasOwnProperty.call(
                                      draftChanges,
                                      item.id
                                    );
                                    const currentAccountId = hasDraft
                                      ? draftChanges[item.id]
                                      : (item.account?.id ?? null);
                                    const isModified = hasDraft;
                                    const options =
                                      item.key === 'petty_cash_advance'
                                        ? filterPettyCashAdvanceAccountOptions(
                                            accountOptions,
                                            currentAccountId
                                          )
                                        : accountOptions;

                                    return (
                                      <Table.Tr
                                        key={item.id}
                                        bg={isModified ? 'orange.0' : undefined}
                                      >
                                        <Table.Td pl="xl">
                                          <Text fz="sm" fw={500} c="dark.7">
                                            {item.label}
                                          </Text>
                                          <Text fz="xs" c="dimmed" ff="monospace">
                                            {item.key}
                                          </Text>
                                        </Table.Td>
                                        <Table.Td>
                                          <Select
                                            data={options}
                                            value={currentAccountId}
                                            onChange={(val) => handleAccountChange(item.id, val)}
                                            searchable
                                            clearable
                                            disabled={isAccountsLoading}
                                            placeholder={st('mapping.selectAccount')}
                                            size="xs"
                                            radius="md"
                                          />
                                        </Table.Td>
                                      </Table.Tr>
                                    );
                                  })}
                                </Fragment>
                              );
                            })}
                          </Table.Tbody>
                        </Table>
                      </Table.ScrollContainer>
                    </Paper>
                  )}
                </Stack>
              </Box>
              <Box p="md" style={{ display: activeTab === 'opname' ? undefined : 'none' }}>
                {opnameSection?.(search)}
              </Box>
            </Tabs.Panel>
          </Tabs>
        </Paper>
      </Stack>
    </SettingsLayout>
  );
}
