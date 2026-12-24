import { useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { Button, Drawer, Group, Modal, Paper, Stack, Text } from '@mantine/core';
import { IconRefresh } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { PaymentTerm } from '@/module/settings/domain/paymentTerm';
import {
  fetchPaymentTerms,
  type PaymentTermListParams,
} from '@/module/settings/infrastructure/paymentTermApi';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import { SettingsImportAction } from '@/module/settings/presentation/components/SettingsImportAction';
import { PaymentTermDeleteDialog } from '@/module/settings/presentation/components/paymentTerms/PaymentTermDeleteDialog';
import { PaymentTermFilters } from '@/module/settings/presentation/components/paymentTerms/PaymentTermFilters';
import { PaymentTermTable } from '@/module/settings/presentation/components/paymentTerms/PaymentTermTable';
import {
  usePaymentTermList,
  useSetPaymentTermStatus,
} from '@/module/settings/presentation/hooks/usePaymentTermQueries';
import { usePaymentTermListParams } from '@/module/settings/presentation/hooks/usePaymentTermListParams';
import { settingKeys } from '@/module/settings/presentation/hooks/settingKeys';
import drawerStyles from '@/components/FixedDrawer/FixedDrawer.module.css';
import { PaymentTermFormBody } from './PaymentTermFormPage';

export default function PaymentTermPage() {
  const { t: st } = useTranslation('settings');
  const filters = usePaymentTermListParams();
  const list = usePaymentTermList(filters.listParams);
  const countCategories = ['all', 'service', 'goods', 'both'] as const;
  const countQueries = useQueries({
    queries: countCategories.map((category) => {
      const params: PaymentTermListParams = {
        q: filters.listParams.q,
        isActive: filters.listParams.isActive,
        appliesTo: category === 'all' ? undefined : category,
        page: 1,
        limit: 1,
      };
      return {
        queryKey: settingKeys.paymentTermList(params),
        queryFn: () => fetchPaymentTerms(params),
      };
    }),
  });
  const counts = Object.fromEntries(
    countCategories.map((category, index) => [category, countQueries[index].data?.pagination.total])
  );
  const setStatus = useSetPaymentTermStatus();
  const [deleting, setDeleting] = useState<PaymentTerm | null>(null);
  const [editing, setEditing] = useState<PaymentTerm | null | 'new'>(null);
  const [formDirty, setFormDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  const closeDrawer = () => {
    if (formDirty) {
      setConfirmClose(true);
      return;
    }
    setEditing(null);
  };
  const goToNew = () => {
    setFormDirty(false);
    setEditing('new');
  };

  return (
    <SettingsLayout
      title={st('paymentTerm.title')}
      description={st('paymentTerm.description')}
      action={
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<IconRefresh size={16} />}
            loading={list.isFetching && !list.isLoading}
            onClick={() => list.refetch()}
          >
            {st('common.refresh')}
          </Button>
          <SettingsImportAction
            kind="paymentTerms"
            label={st('paymentTerm.addNew')}
            onAdd={goToNew}
          />
        </Group>
      }
    >
      <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
        <PaymentTermFilters filters={filters} counts={counts} />
        <Stack p="md">
          <PaymentTermTable
            data={list.data}
            loading={list.isLoading}
            failed={list.isError}
            hasFilters={filters.hasFilters}
            statusPendingId={setStatus.isPending ? setStatus.variables?.id : undefined}
            onRetry={() => list.refetch()}
            onResetFilters={filters.reset}
            onAddNew={goToNew}
            onPageChange={filters.setPage}
            onEdit={(term) => {
              setFormDirty(false);
              setEditing(term);
            }}
            onToggleStatus={(term) => setStatus.mutate({ id: term.id, isActive: !term.isActive })}
            onDelete={setDeleting}
          />
        </Stack>
      </Paper>

      <PaymentTermDeleteDialog term={deleting} onClose={() => setDeleting(null)} />
      <Drawer
        opened={editing !== null}
        onClose={closeDrawer}
        position="right"
        size="xl"
        title={st(
          editing === 'new' ? 'paymentTerm.form.titleCreate' : 'paymentTerm.form.titleEdit'
        )}
        classNames={{ header: drawerStyles.header }}
        styles={{
          content: { display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 },
          title: { fontSize: 'var(--mantine-font-size-lg)', fontWeight: 700 },
          header: {
            flexShrink: 0,
            position: 'relative',
            zIndex: 2,
            background: 'var(--mantine-color-white)',
          },
          body: { flex: 1, minHeight: 0, overflow: 'visible', padding: 0 },
        }}
      >
        {editing && (
          <PaymentTermFormBody
            key={editing === 'new' ? 'new' : editing.id}
            term={editing === 'new' ? null : editing}
            inDrawer
            onCancel={closeDrawer}
            onDirtyChange={setFormDirty}
            onDone={() => {
              setFormDirty(false);
              setEditing(null);
            }}
          />
        )}
      </Drawer>
      <Modal
        opened={confirmClose}
        onClose={() => setConfirmClose(false)}
        title={st('paymentTerm.form.leaveTitle')}
        centered
      >
        <Stack>
          <Text size="sm">{st('paymentTerm.form.leaveBody')}</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setConfirmClose(false)}>
              {st('paymentTerm.form.leaveStay')}
            </Button>
            <Button
              color="red"
              onClick={() => {
                setConfirmClose(false);
                setFormDirty(false);
                setEditing(null);
              }}
            >
              {st('paymentTerm.form.leaveConfirm')}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </SettingsLayout>
  );
}
