import { useMemo, useState } from 'react';
import {
  ActionIcon,
  Box,
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useForm } from '@mantine/form';
import { IconEdit, IconPlus, IconRefresh, IconTrash } from '@tabler/icons-react';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import { SettingsImportAction } from '@/module/settings/presentation/components/SettingsImportAction';
import { TaxListFilters } from '@/module/settings/presentation/components/TaxListFilters';
import { SETTINGS_PAGE_SIZE } from '@/module/settings/presentation/components/SettingsPagination';
import { SettingsPaginationSummary } from '@/module/settings/presentation/components/SettingsPaginationSummary';
import { TaxFormDrawer } from '@/module/settings/presentation/components/TaxFormDrawer';
import type { TaxFormState } from '@/module/settings/presentation/components/TaxFormDrawer';
import {
  useCreateTax,
  useDeleteTax,
  useTaxes,
  useUpdateTax,
} from '@/module/settings/presentation/hooks/useTaxes';
import type { AccountRef, Tax } from '@/module/settings/domain/settingTypes';

import {
  buildTaxPayload,
  DEFAULT_TAX_RATE,
  validateTaxName,
  validateTaxRate,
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

export default function TaxSettingPage() {
  const { t: st } = useTranslation('settings');
  const { data: taxes = [], isLoading, refetch } = useTaxes();
  const createMutation = useCreateTax();
  const updateMutation = useUpdateTax();
  const deleteMutation = useDeleteTax();

  const [search, setSearch] = useState('');
  const [accountFilter, setAccountFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Modal State
  const [modalOpened, { open: openModal, close: closeModal }] = useDisclosure(false);
  const [editingTax, setEditingTax] = useState<Tax | null>(null);

  // Delete Confirmation State
  const [deleteModalOpened, { open: openDeleteModal, close: closeDeleteModal }] =
    useDisclosure(false);
  const [deletingTax, setDeletingTax] = useState<Tax | null>(null);

  const { accounts: salesAccountList } = useSimpleAccounts({ type: 'tax_sales' });
  const { accounts: purchaseAccountList } = useSimpleAccounts({ type: 'tax_purchase' });
  /** The full chart resolves saved ids when a typed tax list omits a legacy selection. */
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
  const msg = (key: SettingValidationKey | null) => (key ? st(key) : null);
  const form = useForm<TaxFormState>({
    initialValues: {
      name: '',
      rate: DEFAULT_TAX_RATE,
      salesAccount: '',
      purchaseAccount: '',
    },
    validate: {
      name: (val) => msg(validateTaxName(val)),
      rate: (val) => {
        const rate = val === '' || !String(val).trim() ? undefined : Number(val);
        return msg(Number.isFinite(rate) ? validateTaxRate(rate) : 'validation.taxRateMin');
      },
    },
  });

  const handleOpenAdd = () => {
    setEditingTax(null);
    form.reset();
    openModal();
  };

  const handleOpenEdit = (tax: Tax) => {
    setEditingTax(tax);
    form.setValues({
      name: tax.name,
      rate: Number(tax.rate) || 0,
      salesAccount:
        typeof tax.salesAccount === 'object' ? tax.salesAccount?.id : tax.salesAccount || '',
      purchaseAccount:
        typeof tax.purchaseAccount === 'object'
          ? tax.purchaseAccount?.id
          : tax.purchaseAccount || '',
    });
    openModal();
  };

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
    closeModal();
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
    const found = accounts.find((a) => a.value === accVal);
    return found ? found.label : accVal;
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
        <TaxListFilters
          search={search}
          accountFilter={accountFilter}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          onAccountFilterChange={(value) => {
            setAccountFilter(value);
            setPage(1);
          }}
        />

        <Stack p="md" gap="md">
          {isLoading ? (
            <Box p="xl">
              <Stack gap="md">
                <Skeleton height={40} radius="md" />
                <Skeleton height={40} radius="md" />
              </Stack>
            </Box>
          ) : filteredTaxes.length === 0 ? (
            <Box p="xl" ta="center">
              <Title order={4} c="dark.8">
                {st('tax.emptyTitle')}
              </Title>
              <Text size="sm" c="dimmed" mt={4} maw={400} mx="auto">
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
            </Box>
          ) : (
            <Stack gap="md">
              <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
                <Table.ScrollContainer minWidth={900}>
                  <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
                    <Table.Thead bg="gray.0">
                      <Table.Tr>
                        <Table.Th style={{ width: '24%' }}>{st('tax.colName')}</Table.Th>
                        <Table.Th style={{ width: '12%' }}>{st('tax.colRate')}</Table.Th>
                        <Table.Th style={{ width: '26%' }}>{st('tax.colSalesAccount')}</Table.Th>
                        <Table.Th style={{ width: '26%' }}>{st('tax.colPurchaseAccount')}</Table.Th>
                        <Table.Th style={{ width: '12%', textAlign: 'right' }}>
                          {st('common.actions')}
                        </Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {visibleTaxes.map((tax) => (
                        <Table.Tr key={tax.id}>
                          <Table.Td>
                            <Text fw={600} size="sm" c="dark.8">
                              {tax.name}
                            </Text>
                          </Table.Td>
                          <Table.Td>
                            <Text size="sm" c="dark.7">
                              {tax.rate}%
                            </Text>
                          </Table.Td>
                          <Table.Td>
                            <Text size="sm" c="dark.7">
                              {getAccountLabel(tax.salesAccount)}
                            </Text>
                          </Table.Td>
                          <Table.Td>
                            <Text size="sm" c="dark.7">
                              {getAccountLabel(tax.purchaseAccount)}
                            </Text>
                          </Table.Td>
                          <Table.Td style={{ textAlign: 'right' }}>
                            <Group gap={4} justify="flex-end" wrap="nowrap">
                              <Tooltip label={st('tax.edit')}>
                                <ActionIcon
                                  variant="subtle"
                                  color="primary"
                                  onClick={() => handleOpenEdit(tax)}
                                >
                                  <IconEdit size={16} />
                                </ActionIcon>
                              </Tooltip>
                              <Tooltip label={st('tax.delete')}>
                                <ActionIcon
                                  variant="subtle"
                                  color="red"
                                  onClick={() => {
                                    setDeletingTax(tax);
                                    openDeleteModal();
                                  }}
                                >
                                  <IconTrash size={16} />
                                </ActionIcon>
                              </Tooltip>
                            </Group>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
              </Paper>
              <SettingsPaginationSummary
                total={filteredTaxes.length}
                page={currentPage}
                onChange={setPage}
                showing={st('tax.paginationShowing')}
                of={st('tax.paginationOf')}
                noun={st('tax.paginationUnits')}
              />
            </Stack>
          )}
        </Stack>
      </Paper>

      <TaxFormDrawer
        opened={modalOpened}
        onClose={closeModal}
        isEditing={Boolean(editingTax)}
        form={form}
        onSubmit={handleSubmit}
        isPending={createMutation.isPending || updateMutation.isPending}
        salesAccounts={salesAccounts}
        purchaseAccounts={purchaseAccounts}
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
