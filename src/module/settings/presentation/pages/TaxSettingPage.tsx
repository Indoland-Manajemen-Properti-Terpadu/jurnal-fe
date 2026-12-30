import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Group,
  Paper,
  Select,
  Skeleton,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useForm } from '@mantine/form';
import { IconPercentage, IconPlus, IconRefresh, IconSearch } from '@tabler/icons-react';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import { SettingsImportAction } from '@/module/settings/presentation/components/SettingsImportAction';
import { SETTINGS_PAGE_SIZE } from '@/module/settings/presentation/components/SettingsPagination';
import { SettingsPaginationSummary } from '@/module/settings/presentation/components/SettingsPaginationSummary';
import { TaxSettingsTable } from '@/module/settings/presentation/components/TaxSettingsTable';
import {
  useCreateTax,
  useDeleteTax,
  useTaxes,
  useUpdateTax,
} from '@/module/settings/presentation/hooks/useTaxes';
import type { AccountRef, Tax } from '@/module/settings/domain/settingTypes';

import {
  buildTaxPayload,
  validateTaxName,
  validateTaxRate,
  validateTaxType,
  type TaxFormValues,
  type SettingValidationKey,
} from '@/module/settings/domain/settingRules';
import { useTranslation } from '@/i18n';

import { useSimpleAccounts } from '@/module/chart-of-accounts';
import { useAccountOptions } from '@/module/settings/presentation/hooks/useAccountOptions';
import {
  buildAccountOptions,
  filterTaxAccountOptions,
} from '@/module/settings/domain/accountOptions';
import { DeleteConfirmModal } from '@/module/settings/presentation/components/DeleteConfirmModal';
import TaxFormDrawer from '@/module/settings/presentation/components/TaxFormDrawer';

export default function TaxSettingPage() {
  const { t: st } = useTranslation('settings');
  const { data: taxes = [], isLoading, refetch } = useTaxes();
  const createMutation = useCreateTax();
  const updateMutation = useUpdateTax();
  const deleteMutation = useDeleteTax();

  const [search, setSearch] = useState('');
  const [accountFilter, setAccountFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Tax drawer state
  const [drawerOpened, { open: openDrawer, close: closeDrawer }] = useDisclosure(false);
  const [editingTax, setEditingTax] = useState<Tax | null>(null);

  // Delete Confirmation State
  const [deleteModalOpened, { open: openDeleteModal, close: closeDeleteModal }] =
    useDisclosure(false);
  const [deletingTax, setDeletingTax] = useState<Tax | null>(null);

  const msg = (key: SettingValidationKey | null) => (key ? st(key) : null);
  const form = useForm<TaxFormValues>({
    initialValues: {
      name: '',
      taxType: 'ppn',
      rate: '',
      dppMode: 'full',
      dppNumerator: 11,
      dppDenominator: 12,
      salesAccount: '',
      purchaseAccount: '',
    },
    validate: {
      name: (val) => msg(validateTaxName(val)),
      taxType: (val) => msg(validateTaxType(val)),
      rate: (val) => msg(validateTaxRate(val)),
    },
  });
  const { accounts: salesAccountList } = useSimpleAccounts({ type: 'tax_sales' });
  const purchaseAccountType =
    form.values.taxType === 'other'
      ? 'tax_withholding_purchase'
      : form.values.taxType === 'ppn'
        ? 'tax_purchase'
        : undefined;
  const { accounts: purchaseAccountList } = useSimpleAccounts(
    purchaseAccountType ? { type: purchaseAccountType } : undefined,
    Boolean(purchaseAccountType)
  );
  /** Every account, only to turn a saved id into a name: a tax can point at an account outside the filtered lists. */
  const { accounts } = useAccountOptions();
  const currentSalesAccountId =
    typeof editingTax?.salesAccount === 'object'
      ? editingTax.salesAccount?.id
      : editingTax?.salesAccount;
  const currentPurchaseAccountId =
    typeof editingTax?.purchaseAccount === 'object'
      ? editingTax.purchaseAccount?.id
      : editingTax?.purchaseAccount;
  const salesAccounts = useMemo(
    () =>
      filterTaxAccountOptions(
        buildAccountOptions(salesAccountList),
        currentSalesAccountId,
        accounts
      ),
    [salesAccountList, currentSalesAccountId, accounts]
  );
  const purchaseAccounts = useMemo(
    () =>
      filterTaxAccountOptions(
        buildAccountOptions(purchaseAccountList),
        currentPurchaseAccountId,
        accounts
      ),
    [purchaseAccountList, currentPurchaseAccountId, accounts]
  );

  const handleOpenAdd = () => {
    setEditingTax(null);
    form.reset();
    openDrawer();
  };

  const handleOpenEdit = (tax: Tax) => {
    const taxType =
      tax.taxType === 'ppn'
        ? 'ppn'
        : tax.taxType === 'other' || tax.taxType === 'pph' || /pph/i.test(tax.name)
          ? 'other'
          : 'ppn';
    setEditingTax(tax);
    form.setValues({
      name: tax.name,
      taxType,
      rate: Number(tax.rate) || 0,
      dppMode: (tax.dppNumerator ?? 1) === 1 && (tax.dppDenominator ?? 1) === 1 ? 'full' : 'other',
      dppNumerator: tax.dppNumerator ?? 11,
      dppDenominator: tax.dppDenominator ?? 12,
      salesAccount:
        typeof tax.salesAccount === 'object' ? tax.salesAccount?.id : tax.salesAccount || '',
      purchaseAccount:
        typeof tax.purchaseAccount === 'object'
          ? tax.purchaseAccount?.id
          : tax.purchaseAccount || '',
    });
    openDrawer();
  };

  const isPpnTax = (tax: Tax) => tax.taxType === 'ppn' || (!tax.taxType && !/pph/i.test(tax.name));

  const handleSubmit = async (values: typeof form.values) => {
    const rate = Number(values.rate);
    if (values.rate === '' || !Number.isFinite(rate)) return;
    const payload = buildTaxPayload({ ...values, rate });

    if (editingTax) {
      await updateMutation.mutateAsync({
        id: editingTax.id,
        payload,
      });
    } else {
      await createMutation.mutateAsync(payload);
    }
    closeDrawer();
  };

  const handleConfirmDelete = async () => {
    if (!deletingTax) return;
    await deleteMutation.mutateAsync(deletingTax.id);
    closeDeleteModal();
  };

  const filteredTaxes = taxes.filter((tax) => {
    const mapped = Boolean(tax.salesAccount || tax.purchaseAccount);
    return (
      (accountFilter === 'all' || (accountFilter === 'mapped' ? mapped : !mapped)) &&
      (tax.name.toLowerCase().includes(search.toLowerCase()) || String(tax.rate).includes(search))
    );
  });
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredTaxes.length / SETTINGS_PAGE_SIZE))
  );
  const visibleTaxes = filteredTaxes.slice(
    (currentPage - 1) * SETTINGS_PAGE_SIZE,
    currentPage * SETTINGS_PAGE_SIZE
  );

  const getAccountLabel = (accVal: AccountRef | undefined) => {
    if (!accVal) return '—';
    if (typeof accVal === 'object') {
      return `${accVal.accountNumber ? `${accVal.accountNumber} - ` : ''}${accVal.name}`;
    }
    return accounts.find((a) => a.value === accVal)?.label ?? accVal;
  };

  const accountCell = (accVal: AccountRef | undefined) => {
    const label = getAccountLabel(accVal);
    const parts = label.match(/^([^ ]+) - (.+)$/);
    return parts ? (
      <Stack gap={0}>
        <Text size="sm">{parts[2]}</Text>
        <Text size="xs" c="dimmed">
          {parts[1]}
        </Text>
      </Stack>
    ) : (
      <Text size="sm">{label}</Text>
    );
  };

  return (
    <SettingsLayout
      title={st('tax.title')}
      description={st('tax.description')}
      action={
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<IconRefresh size={16} />}
            onClick={() => refetch()}
          >
            {st('common.refresh')}
          </Button>
          <SettingsImportAction kind="taxes" label={st('tax.addNew')} onAdd={handleOpenAdd} />
        </Group>
      }
    >
      <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
        <Group
          p="md"
          gap="sm"
          align="center"
          wrap="wrap"
          style={{
            backgroundColor: 'var(--mantine-color-gray-0)',
            borderBottom: '1px solid var(--mantine-color-gray-3)',
          }}
        >
          <TextInput
            placeholder={st('tax.search')}
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(event) => {
              setSearch(event.currentTarget.value);
              setPage(1);
            }}
            w={{ base: '100%', sm: 320 }}
            radius="md"
          />
          <Select
            aria-label={st('listFilter.account')}
            data={[
              { value: 'all', label: st('listFilter.all') },
              { value: 'mapped', label: st('listFilter.mapped') },
              { value: 'unmapped', label: st('listFilter.unmapped') },
            ]}
            value={accountFilter}
            onChange={(value) => {
              setAccountFilter(value ?? 'all');
              setPage(1);
            }}
            w={{ base: '100%', sm: 190 }}
            allowDeselect={false}
          />
        </Group>
        {isLoading ? (
          <Stack p="xl" gap="md">
            <Skeleton height={40} radius="md" />
            <Skeleton height={40} radius="md" />
          </Stack>
        ) : filteredTaxes.length === 0 ? (
          <Stack align="center" justify="center" ta="center" mih={350} p="xl" gap="xs">
            <ThemeIcon size={48} radius="xl" color="teal" variant="light" mb="sm">
              <IconPercentage size={24} />
            </ThemeIcon>
            <Title order={2} c="dark.8">
              {st('tax.emptyTitle')}
            </Title>
            <Text size="md" c="dimmed" mt={4} maw={440}>
              {st('tax.emptyDescription')}
            </Text>
            <Button
              mt="md"
              color="primary"
              leftSection={<IconPlus size={16} />}
              onClick={handleOpenAdd}
            >
              {st('tax.addTax')}
            </Button>
          </Stack>
        ) : (
          <TaxSettingsTable
            taxes={visibleTaxes}
            isPpnTax={isPpnTax}
            accountCell={accountCell}
            labels={{
              name: st('tax.colName'),
              rate: st('tax.colRate'),
              impact: st('tax.impactColumn'),
              salesAccount: st('tax.salesColumn'),
              purchaseAccount: st('tax.purchaseColumn'),
              status: st('tax.statusColumn'),
              actions: st('common.actions'),
              active: st('tax.active'),
              inactive: st('tax.inactive'),
              impactAdd: st('tax.impactAdd'),
              impactDeduct: st('tax.impactDeduct'),
              edit: st('tax.edit'),
              activate: st('tax.activate'),
              deactivate: st('tax.deactivate'),
              delete: st('tax.delete'),
              dpp: st('tax.dppShort'),
            }}
            onEdit={handleOpenEdit}
            onToggle={(tax) =>
              updateMutation.mutate({
                id: tax.id,
                payload: { isActive: tax.isActive === false },
              })
            }
            onDelete={(tax) => {
              setDeletingTax(tax);
              openDeleteModal();
            }}
          />
        )}
        {taxes.length > 0 && (
          <Box px="md" py="md">
            <SettingsPaginationSummary
              total={filteredTaxes.length}
              page={currentPage}
              onChange={setPage}
              showing={st('tax.paginationShowing')}
              of={st('tax.paginationOf')}
              noun={st('tax.paginationUnits')}
            />
          </Box>
        )}
      </Paper>

      <TaxFormDrawer
        opened={drawerOpened}
        onClose={closeDrawer}
        editing={Boolean(editingTax)}
        loading={createMutation.isPending || updateMutation.isPending}
        form={form}
        salesAccounts={salesAccounts}
        purchaseAccounts={purchaseAccounts}
        onSubmit={handleSubmit}
      />

      <DeleteConfirmModal
        opened={deleteModalOpened}
        onClose={closeDeleteModal}
        title={st('tax.deleteTitle')}
        onConfirm={handleConfirmDelete}
        loading={deleteMutation.isPending}
      >
        {st('tax.deleteConfirm')} <strong>{deletingTax?.name}</strong>
        {st('tax.deleteNote')}
      </DeleteConfirmModal>
    </SettingsLayout>
  );
}
