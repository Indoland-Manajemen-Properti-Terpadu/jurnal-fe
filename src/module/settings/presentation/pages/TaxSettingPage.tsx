import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Group,
  Menu,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useForm } from '@mantine/form';
import {
  IconDotsVertical,
  IconPercentage,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import { SETTINGS_PAGE_SIZE } from '@/module/settings/presentation/components/SettingsPagination';
import { SettingsPaginationSummary } from '@/module/settings/presentation/components/SettingsPaginationSummary';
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
import TaxFormModal from '@/module/settings/presentation/components/TaxFormModal';

export default function TaxSettingPage() {
  const { t: st } = useTranslation('settings');
  const { data: taxes = [], isLoading } = useTaxes();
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
    openModal();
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
    openModal();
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
        <Button color="primary" leftSection={<IconPlus size={16} />} onClick={handleOpenAdd}>
          {st('tax.addNew')}
        </Button>
      }
    >
      <Stack gap="lg">
        <Paper withBorder p="md" radius="md" bg="white">
          <Group justify="space-between" wrap="wrap" gap="md">
            <Group gap="xs">
              <ThemeIcon size={28} radius="md" color="blue" variant="light">
                <IconPercentage size={16} />
              </ThemeIcon>
              <Text fw={600} size="sm" c="dark.8">
                {st('tax.listPrefix')}
              </Text>
            </Group>
            <Group gap="sm" wrap="wrap">
              <TextInput
                placeholder={st('tax.search')}
                leftSection={<IconSearch size={16} />}
                value={search}
                onChange={(event) => {
                  setSearch(event.currentTarget.value);
                  setPage(1);
                }}
                w={{ base: '100%', sm: 260 }}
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
          </Group>
          {isLoading ? (
            <Card withBorder radius="md" p="xl" bg="white">
              <Stack gap="md">
                <Skeleton height={40} radius="md" />
                <Skeleton height={40} radius="md" />
              </Stack>
            </Card>
          ) : filteredTaxes.length === 0 ? (
            <Paper withBorder p="xl" radius="md" ta="center" bg="white">
              <ThemeIcon size={48} radius="xl" color="teal" variant="light" mx="auto" mb="sm">
                <IconPercentage size={24} />
              </ThemeIcon>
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
            </Paper>
          ) : (
            <Paper bg="white" style={{ overflow: 'hidden' }}>
              <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
                <Table.Thead bg="gray.0" style={{ textTransform: 'uppercase', fontSize: 11 }}>
                  <Table.Tr>
                    <Table.Th>{st('tax.colName')}</Table.Th>
                    <Table.Th>{st('tax.colRate')}</Table.Th>
                    <Table.Th>{st('tax.impactColumn')}</Table.Th>
                    <Table.Th>{st('tax.salesColumn')}</Table.Th>
                    <Table.Th>{st('tax.purchaseColumn')}</Table.Th>
                    <Table.Th>{st('tax.statusColumn')}</Table.Th>
                    <Table.Th style={{ textAlign: 'center' }}>{st('common.actions')}</Table.Th>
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
                        <Text size="sm">{tax.rate}%</Text>
                      </Table.Td>
                      <Table.Td>
                        <Text size="sm">
                          {isPpnTax(tax) ? st('tax.impactAdd') : st('tax.impactDeduct')}
                        </Text>
                      </Table.Td>
                      <Table.Td>{accountCell(tax.salesAccount)}</Table.Td>
                      <Table.Td>{accountCell(tax.purchaseAccount)}</Table.Td>
                      <Table.Td>
                        <Badge color={tax.isActive === false ? 'gray' : 'green'} variant="light">
                          {tax.isActive === false ? st('tax.inactive') : st('tax.active')}
                        </Badge>
                      </Table.Td>
                      <Table.Td style={{ textAlign: 'center' }}>
                        <Menu position="bottom-end" withinPortal>
                          <Menu.Target>
                            <Button
                              aria-label={`${st('common.actions')} ${tax.name}`}
                              variant="subtle"
                              size="xs"
                              px={6}
                            >
                              <IconDotsVertical size={16} />
                            </Button>
                          </Menu.Target>
                          <Menu.Dropdown>
                            <Menu.Item onClick={() => handleOpenEdit(tax)}>
                              {st('tax.edit')}
                            </Menu.Item>
                            <Menu.Item
                              onClick={() =>
                                updateMutation.mutate({
                                  id: tax.id,
                                  payload: { isActive: tax.isActive === false },
                                })
                              }
                            >
                              {tax.isActive === false ? st('tax.activate') : st('tax.deactivate')}
                            </Menu.Item>
                            <Menu.Item
                              color="red"
                              leftSection={<IconTrash size={15} />}
                              onClick={() => {
                                setDeletingTax(tax);
                                openDeleteModal();
                              }}
                            >
                              {st('tax.delete')}
                            </Menu.Item>
                          </Menu.Dropdown>
                        </Menu>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Paper>
          )}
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

      <TaxFormModal
        opened={modalOpened}
        onClose={closeModal}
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
