import { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useForm } from '@mantine/form';
import { IconEdit, IconPlus, IconRefresh, IconSearch, IconTrash } from '@tabler/icons-react';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import { SettingsImportAction } from '@/module/settings/presentation/components/SettingsImportAction';
import { SETTINGS_PAGE_SIZE } from '@/module/settings/presentation/components/SettingsPagination';
import { SettingsPaginationSummary } from '@/module/settings/presentation/components/SettingsPaginationSummary';
import {
  useCreatePaymentMethod,
  useDeletePaymentMethod,
  usePaymentMethods,
  useUpdatePaymentMethod,
} from '@/module/settings/presentation/hooks/usePaymentMethods';
import type { AccountRef, PaymentMethod } from '@/module/settings/domain/settingTypes';
import {
  validateAdminFee,
  validateFeeAccount,
  validatePaymentMethodName,
  type SettingValidationKey,
} from '@/module/settings/domain/settingRules';
import { useTranslation } from '@/i18n';
import {
  PaymentMethodFormModal,
  type PaymentMethodFormValues,
} from '@/module/settings/presentation/components/PaymentMethodFormModal';
import { useAccountOptions } from '@/module/settings/presentation/hooks/useAccountOptions';
import { DeleteConfirmModal } from '@/module/settings/presentation/components/DeleteConfirmModal';

export default function PaymentMethodPage() {
  const { t: st } = useTranslation('settings');
  const { data: methods = [], isLoading, refetch } = usePaymentMethods();
  const createMutation = useCreatePaymentMethod();
  const updateMutation = useUpdatePaymentMethod();
  const deleteMutation = useDeletePaymentMethod();

  const [search, setSearch] = useState('');
  const [feeFilter, setFeeFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [modalOpened, { open: openModal, close: closeModal }] = useDisclosure(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);

  const [deleteModalOpened, { open: openDeleteModal, close: closeDeleteModal }] =
    useDisclosure(false);
  const [deletingMethod, setDeletingMethod] = useState<PaymentMethod | null>(null);

  // Load COA accounts safely
  const { accounts, isAccountsLoading } = useAccountOptions((account) => {
    const category =
      account.type || account.category?.name || (account.isBankAndCash ? 'Kas & Bank' : '');
    return category ? ` (${category})` : '';
  });
  const isDepositMethod = editingMethod?.external_id === 'proapps-deposit';
  const defaultAccounts = accounts.filter(
    (account) => account.categoryID === 'KB' || (isDepositMethod && account.categoryID === 'KLL')
  );
  const feeAccounts = accounts.filter(
    (account) => account.categoryID === 'BOP' || account.categoryID === 'BLN'
  );
  const withCurrentSelection = (
    options: typeof accounts,
    selection: PaymentMethod['defaultAccount']
  ) => {
    const id = typeof selection === 'object' ? selection?.id : selection;
    if (!id || options.some((account) => account.value === id)) return options;
    const label =
      typeof selection === 'object' && selection?.name
        ? `${selection.accountNumber ? `${selection.accountNumber} - ` : ''}${selection.name}`
        : id;
    return [...options, { value: id, label, disabled: true }];
  };

  const msg = (key: SettingValidationKey | null) => (key ? st(key) : null);
  const form = useForm<PaymentMethodFormValues>({
    initialValues: {
      name: '',
      adminFee: 0,
      defaultAccount: null,
      feeAccount: null,
    },
    validate: {
      name: (val) => msg(validatePaymentMethodName(val)),
      adminFee: (val) => msg(validateAdminFee(val)),
      feeAccount: (val, values) => msg(validateFeeAccount(values.adminFee, val)),
    },
  });

  const handleOpenAdd = () => {
    setEditingMethod(null);
    form.reset();
    openModal();
  };

  const handleOpenEdit = (method: PaymentMethod) => {
    setEditingMethod(method);
    const defAccId =
      typeof method.defaultAccount === 'object' ? method.defaultAccount?.id : method.defaultAccount;
    const feeAccId =
      typeof method.feeAccount === 'object' ? method.feeAccount?.id : method.feeAccount;

    form.setValues({
      name: method.name,
      adminFee: method.adminFee || 0,
      defaultAccount: defAccId || null,
      feeAccount: feeAccId || null,
    });
    openModal();
  };

  const handleSubmit = async (values: typeof form.values) => {
    const payload = {
      name: values.name,
      adminFee: values.adminFee,
      defaultAccount: values.defaultAccount || null,
      feeAccount: values.adminFee > 0 ? values.feeAccount || null : null,
    };

    if (editingMethod) {
      await updateMutation.mutateAsync({
        id: editingMethod.id,
        payload,
      });
    } else {
      await createMutation.mutateAsync(payload);
    }
    closeModal();
  };

  const handleConfirmDelete = async () => {
    if (!deletingMethod) return;
    await deleteMutation.mutateAsync(deletingMethod.id);
    closeDeleteModal();
  };

  const filteredMethods = methods.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) &&
      (feeFilter === 'all' || (feeFilter === 'with' ? m.adminFee > 0 : m.adminFee === 0))
  );
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredMethods.length / SETTINGS_PAGE_SIZE))
  );
  const visibleMethods = filteredMethods.slice(
    (currentPage - 1) * SETTINGS_PAGE_SIZE,
    currentPage * SETTINGS_PAGE_SIZE
  );

  const getAccountLabel = (acc: AccountRef | undefined) => {
    if (!acc) return null;
    if (typeof acc === 'object') {
      return `${acc.accountNumber ? `${acc.accountNumber} - ` : ''}${acc.name}`;
    }
    const found = accounts.find((a) => a.value === acc);
    return found ? found.label : acc;
  };

  return (
    <SettingsLayout
      title={st('paymentMethod.title')}
      description={st('paymentMethod.description')}
      action={
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<IconRefresh size={16} />}
            onClick={() => refetch()}
          >
            {st('common.refresh')}
          </Button>
          <SettingsImportAction
            kind="paymentMethods"
            label={st('paymentMethod.addNew')}
            onAdd={handleOpenAdd}
          />
        </Group>
      }
    >
      <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
        <Box
          bg="var(--jurnal-color-table-header)"
          px="lg"
          py="sm"
          style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}
        >
          <Group wrap="wrap" gap="sm">
            <Group gap="sm" wrap="wrap">
              <TextInput
                placeholder={st('paymentMethod.search')}
                leftSection={<IconSearch size={16} />}
                value={search}
                onChange={(e) => {
                  setSearch(e.currentTarget.value);
                  setPage(1);
                }}
                w={{ base: '100%', sm: 260 }}
                radius="md"
              />
              <Select
                aria-label={st('listFilter.fee')}
                data={[
                  { value: 'all', label: st('listFilter.all') },
                  { value: 'with', label: st('listFilter.withFee') },
                  { value: 'without', label: st('listFilter.withoutFee') },
                ]}
                value={feeFilter}
                onChange={(value) => {
                  setFeeFilter(value ?? 'all');
                  setPage(1);
                }}
                w={{ base: '100%', sm: 180 }}
                allowDeselect={false}
              />
            </Group>
          </Group>
        </Box>

        <Stack p="md" gap="md">
          {isLoading ? (
            <Box p="xl">
              <Stack gap="md">
                <Skeleton height={40} radius="md" />
                <Skeleton height={40} radius="md" />
              </Stack>
            </Box>
          ) : filteredMethods.length === 0 ? (
            <Box p="xl" ta="center">
              <Title order={4} c="dark.8">
                {st('paymentMethod.emptyTitle')}
              </Title>
              <Text size="sm" c="dimmed" mt={4} maw={400} mx="auto">
                {st('paymentMethod.emptyDescription')}
              </Text>
              <Button
                mt="md"
                color="primary"
                leftSection={<IconPlus size={16} />}
                onClick={handleOpenAdd}
              >
                {st('paymentMethod.addMethod')}
              </Button>
            </Box>
          ) : (
            <Stack gap="md">
              <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
                <Table.ScrollContainer minWidth={760}>
                  <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
                    <Table.Thead bg="gray.0">
                      <Table.Tr>
                        <Table.Th style={{ width: '26%' }}>{st('paymentMethod.colName')}</Table.Th>
                        <Table.Th style={{ width: '27%' }}>
                          {st('paymentMethod.colAccount')}
                        </Table.Th>
                        <Table.Th style={{ width: '14%' }}>{st('paymentMethod.colFee')}</Table.Th>
                        <Table.Th style={{ width: '25%' }}>
                          {st('paymentMethod.colFeeAccount')}
                        </Table.Th>
                        <Table.Th style={{ width: '8%', textAlign: 'right' }}>
                          {st('common.actions')}
                        </Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {visibleMethods.map((method) => {
                        const defLabel = getAccountLabel(method.defaultAccount);
                        const feeLabel = getAccountLabel(method.feeAccount);

                        return (
                          <Table.Tr key={method.id}>
                            <Table.Td>
                              <Group gap="xs">
                                <Text fw={600} size="sm" c="dark.8">
                                  {method.name}
                                </Text>
                                {method.isDefault && (
                                  <Badge color="primary" variant="light" size="xs">
                                    {st('common.default')}
                                  </Badge>
                                )}
                              </Group>
                            </Table.Td>
                            <Table.Td>
                              {defLabel ? (
                                <Text size="sm" c="dark.7" truncate title={defLabel}>
                                  {defLabel}
                                </Text>
                              ) : (
                                <Text size="xs" c="dimmed">
                                  {st('paymentMethod.notSet')}
                                </Text>
                              )}
                            </Table.Td>
                            <Table.Td>
                              {method.adminFee ? (
                                <Text
                                  size="sm"
                                  fw={600}
                                  c="dark.8"
                                  style={{ fontVariantNumeric: 'tabular-nums' }}
                                >
                                  Rp {method.adminFee.toLocaleString('id-ID')}
                                </Text>
                              ) : (
                                <Badge color="gray" variant="light" size="xs">
                                  {st('paymentMethod.free')}
                                </Badge>
                              )}
                            </Table.Td>
                            <Table.Td>
                              {feeLabel ? (
                                <Text size="sm" c="dark.7" truncate title={feeLabel}>
                                  {feeLabel}
                                </Text>
                              ) : method.adminFee > 0 ? (
                                <Badge color="red" variant="light" size="xs">
                                  {st('paymentMethod.notMapped')}
                                </Badge>
                              ) : (
                                <Text size="xs" c="dimmed">
                                  {st('paymentMethod.none')}
                                </Text>
                              )}
                            </Table.Td>
                            <Table.Td style={{ textAlign: 'right' }}>
                              <Group gap={4} justify="flex-end" wrap="nowrap">
                                <Tooltip label={st('paymentMethod.edit')}>
                                  <ActionIcon
                                    variant="subtle"
                                    color="primary"
                                    onClick={() => handleOpenEdit(method)}
                                  >
                                    <IconEdit size={16} />
                                  </ActionIcon>
                                </Tooltip>
                                <Tooltip label={st('paymentMethod.delete')}>
                                  <ActionIcon
                                    variant="subtle"
                                    color="red"
                                    onClick={() => {
                                      setDeletingMethod(method);
                                      openDeleteModal();
                                    }}
                                  >
                                    <IconTrash size={16} />
                                  </ActionIcon>
                                </Tooltip>
                              </Group>
                            </Table.Td>
                          </Table.Tr>
                        );
                      })}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
              </Paper>
              <SettingsPaginationSummary
                total={filteredMethods.length}
                page={currentPage}
                onChange={setPage}
                showing={st('paymentMethod.paginationShowing')}
                of={st('paymentMethod.paginationOf')}
                noun={st('paymentMethod.paginationUnits')}
              />
            </Stack>
          )}
        </Stack>
      </Paper>

      {/* Form Modal */}
      <PaymentMethodFormModal
        opened={modalOpened}
        onClose={closeModal}
        isEditing={Boolean(editingMethod)}
        form={form}
        onSubmit={handleSubmit}
        isPending={createMutation.isPending || updateMutation.isPending}
        defaultAccounts={withCurrentSelection(defaultAccounts, editingMethod?.defaultAccount)}
        feeAccounts={withCurrentSelection(feeAccounts, editingMethod?.feeAccount)}
        isAccountsLoading={isAccountsLoading}
      />

      <DeleteConfirmModal
        opened={deleteModalOpened}
        onClose={closeDeleteModal}
        title={st('paymentMethod.deleteTitle')}
        onConfirm={handleConfirmDelete}
        loading={deleteMutation.isPending}
      >
        {st('paymentMethod.deleteConfirm')} <strong>{deletingMethod?.name}</strong>?
      </DeleteConfirmModal>
    </SettingsLayout>
  );
}
