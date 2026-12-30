import { useState } from 'react';
import { IconChevronDown } from '@tabler/icons-react';
import {
  Paper,
  SimpleGrid,
  Anchor,
  Divider,
  Alert,
  Button,
  Group,
  Menu,
  Modal,
  Stack,
  Table,
  Text,
  TextInput,
  Loader,
} from '@mantine/core';
import { dateFormatV1 } from '@/utils/formatDate';
import { Link, generatePath, useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { routes } from '@/router/routes';
import { MasterImportModal } from '@/components/ui/MasterImport/MasterImportModal';
import { useTranslation } from '@/i18n';
import { useMyGrants } from '@/module/user-management';
import { toApiError } from '@/lib/http/apiError';

import {
  listOpenings,
  decideOpening,
  previewOpening,
  downloadOpening,
  commitOpening,
  type OpeningDocument,
} from '@/module/inventory/infrastructure/openingStockApi';
import { PageFrame } from '../shared/DetailFrame';
import { inventoryKeys, useInventoryScope } from '../../hooks/inventoryKeys';

import { OpeningStockHeader, Status } from './OpeningStockHeader';

export function useOpeningStock(show: () => void) {
  const { can, grants, isReady } = useMyGrants();
  const scope = useInventoryScope();
  const client = useQueryClient();
  const menu = 'JP-STOCK-OPEN';
  const read = isReady && (can(menu, 'read') || grants.isSuperAdmin);
  const list = useQuery({
    queryKey: [...inventoryKeys.all(scope), 'openings'],
    queryFn: listOpenings,
    enabled: !!read,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: inventoryKeys.all(scope) });
    show();
  };
  return {
    scope,
    refresh,
    read,
    create: read && (can(menu, 'create') || grants.isSuperAdmin),
    remove: can(menu, 'delete') || grants.isSuperAdmin,
    approve: can('JP-STOCK-OPEN-APR', 'update') || grants.isSuperAdmin,
    docs: list.data ?? [],
    loading: !isReady || list.isLoading || list.isRefetching,
    error: list.isError,
  };
}
type Props = { state: ReturnType<typeof useOpeningStock> };
function Failure({ error }: { error: unknown }) {
  const { t } = useTranslation('stockMovements');
  const e = toApiError(error);
  return (
    <Alert color="red">{e.serverMessage || e.validationMessage || t('openingStock.failed')}</Alert>
  );
}
export function OpeningActions({ state, transfer }: Props & { transfer?: () => void }) {
  const { t } = useTranslation('stockMovements');
  const navigate = useNavigate();
  const [importOpen, setImportOpen] = useState(false);
  const close = () => setImportOpen(false);
  return (
    <>
      <Menu>
        <Menu.Target>
          <Button rightSection={<IconChevronDown size={16} />}>{t('openingStock.add')}</Button>
        </Menu.Target>
        <Menu.Dropdown>
          {transfer && <Menu.Item onClick={transfer}>{t('transfer')}</Menu.Item>}
          <Menu.Item onClick={() => navigate(routes.inventory.openingStockNew)}>
            {t('openingStock.title')}
          </Menu.Item>
          <Menu.Item onClick={() => setImportOpen(true)}>{t('openingStock.upload')}</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      {importOpen && (
        <MasterImportModal
          opened
          onClose={close}
          canRead
          canCreate
          warningLabel={(account) => `${account} — ${t('openingStock.warn')}`}
          importTitle={t('openingStock.upload')}
          subtitle={t('openingStock.info')}
          saveLabel={t('openingStock.submit')}
          downloadTemplate={downloadOpening}
          preview={previewOpening}
          commit={async (file, token) => {
            const result = await commitOpening(file, token);
            await state.refresh();
            if (result.documentIds?.length === 1) navigate(detailPath(result.documentIds[0]));
            return result;
          }}
        />
      )}
    </>
  );
}
const detailPath = (id: string) => generatePath(routes.inventory.openingStockDetail, { id });
const back = `${routes.inventory.stockMovements}?tab=opening`;
const dateLabel = (date: string) => dateFormatV1(date, 'D MMM YYYY');
const money = (doc: OpeningDocument, value: number) =>
  value.toLocaleString('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: doc.precision,
    maximumFractionDigits: doc.precision,
  });
export function OpeningList({ state }: Props) {
  const { t } = useTranslation('stockMovements');
  if (state.loading) return <Loader />;
  if (state.error) return <Alert color="red">{t('openingStock.failed')}</Alert>;
  return (
    <Paper withBorder radius="lg" style={{ overflow: 'hidden' }}>
      <Table.ScrollContainer minWidth={800}>
        <Table highlightOnHover>
          <Table.Thead bg="gray.0">
            <Table.Tr>
              {['docNumber', 'date', 'warehouse', 'product', 'value', 'author', 'status'].map(
                (k) => (
                  <Table.Th key={k}>{t(`openingStock.${k}`)}</Table.Th>
                )
              )}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {state.docs.map((d) => (
              <Table.Tr key={d.id}>
                <Table.Td>
                  <Anchor component={Link} to={detailPath(d.id)} size="sm" fw={600}>
                    {d.number}
                  </Anchor>
                </Table.Td>
                <Table.Td>{dateLabel(d.date)}</Table.Td>
                <Table.Td>{d.warehouse}</Table.Td>
                <Table.Td>{d.lines.length}</Table.Td>
                <Table.Td>{money(d, d.total)}</Table.Td>
                <Table.Td>{d.createdByName || '—'}</Table.Td>
                <Table.Td>
                  <Status doc={d} />
                  {d.status === 'pending' && !!d.waitingFor?.length && (
                    <Text size="xs" c="dimmed" mt={3}>
                      {d.waitingFor.join(t('openingStock.roleSeparator'))}
                    </Text>
                  )}
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
      {!state.docs.length && (
        <Stack align="center" p="xl" gap="xs">
          <Text fw={700}>{t('openingStock.emptyTitle')}</Text>
          <Text size="sm">{t('openingStock.emptyHelp')}</Text>
        </Stack>
      )}
    </Paper>
  );
}
type Decision = Parameters<typeof decideOpening>[1];
export function OpeningStockDetailPage() {
  const { id } = useParams();
  const { t } = useTranslation('stockMovements');
  const state = useOpeningStock(() => {});
  const [reason, setReason] = useState('');
  const [action, setAction] = useState<Decision | null>(null);
  const save = useMutation({
    mutationFn: (a: Decision) => decideOpening(id!, a, reason.trim()),
    onSuccess: async () => {
      setAction(null);
      setReason('');
      await state.refresh();
    },
  });
  const doc = state.docs.find((d) => d.id === id);
  if (!doc || state.loading || state.error) {
    return (
      <PageFrame backTo={back} backLabel={t('openingStock.back')}>
        {state.loading ? (
          <Loader />
        ) : (
          <Alert color="red">
            {t(state.error ? 'openingStock.failed' : 'openingStock.missing')}
          </Alert>
        )}
      </PageFrame>
    );
  }
  const pending = doc.status === 'pending';
  const roles = doc.waitingFor?.join(t('openingStock.roleSeparator'));
  const requiresReason = action === 'reject' || action === 'cancel';
  const approval = doc.approvedAt
    ? [doc.approvedByName, dateLabel(doc.approvedAt)].filter(Boolean).join(' · ')
    : pending
      ? roles || t('openingStock.pending')
      : doc.status === 'rejected'
        ? doc.closedByName || t('openingStock.rejected')
        : '—';
  const open = (a: Decision) => {
    save.reset();
    setReason('');
    setAction(a);
  };
  const field = (key: string, value: string) => (
    <Stack p="md" gap={2} bg="white">
      <Text size="xs" c="dimmed">
        {t(`openingStock.${key}`)}
      </Text>
      <Text size="sm" fw={600} style={{ overflowWrap: 'anywhere' }}>
        {value}
      </Text>
    </Stack>
  );
  return (
    <PageFrame backTo={back} backLabel={t('openingStock.back')}>
      <OpeningStockHeader doc={doc} remove={state.remove} approve={state.approve} open={open} />
      <Paper withBorder radius="lg" style={{ overflow: 'hidden' }}>
        <Text p="lg" size="sm" fw={700}>
          {t('openingStock.documentInfo')}
        </Text>
        <Divider />
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing={1} bg="gray.2">
          {field('warehouse', doc.warehouse)}
          {field('date', dateLabel(doc.date))}
          {field(
            'author',
            [doc.createdByName, dateLabel(doc.createdAt)].filter(Boolean).join(' · ')
          )}
          {field('approval', approval)}
        </SimpleGrid>
        {doc.note && (
          <>
            <Divider />
            {field('note', doc.note)}
          </>
        )}
        {doc.reason && (
          <>
            <Divider />
            {field('reason', doc.reason)}
          </>
        )}
      </Paper>
      {pending && (
        <Alert
          color="orange"
          bg="var(--mantine-color-orange-0)"
          styles={{
            root: { border: '1px solid var(--mantine-color-orange-1)' },
            title: { color: 'var(--mantine-color-orange-9)' },
            message: { color: 'var(--jurnal-color-text-primary)' },
          }}
          title={roles ? t('openingStock.awaiting', { roles }) : t('openingStock.pending')}
        >
          {t('openingStock.pendingInfo', { warehouse: doc.warehouse })}
        </Alert>
      )}
      {doc.status === 'void' && (
        <Alert color="gray" title={t('openingStock.voidTitle')}>
          {t(doc.approvedAt ? 'openingStock.reversed' : 'openingStock.withdrawn')}
        </Alert>
      )}
      {doc.status === 'posted' && <Alert color="teal">{t('openingStock.postedInfo')}</Alert>}
      {doc.warning && <Alert color="yellow">{t('openingStock.warn')}</Alert>}
      <Paper withBorder radius="lg" style={{ overflow: 'hidden' }}>
        <Stack p="lg" gap={2}>
          <Text fw={700} size="sm">
            {t('openingStock.itemsTitle')}
          </Text>
          <Text c="dimmed" size="xs">
            {t('openingStock.count', { count: doc.lines.length })}
          </Text>
        </Stack>
        <Table.ScrollContainer minWidth={610}>
          <Table>
            <Table.Thead bg="gray.0">
              <Table.Tr>
                {['product', 'quantity', 'unit', 'price', 'value'].map((k) => (
                  <Table.Th key={k} ta={k === 'price' || k === 'value' ? 'right' : 'left'}>
                    {t(`openingStock.${k}`)}
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {doc.lines.map((l) => (
                <Table.Tr key={l.product}>
                  <Table.Td>
                    <Anchor
                      component={Link}
                      to={generatePath(routes.products.detail, { id: l.product })}
                      size="sm"
                    >
                      {l.name}
                    </Anchor>
                    <Text size="xs" c="dimmed">
                      {l.sku}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    {Number(l.quantity).toLocaleString('id-ID', { maximumFractionDigits: 4 })}
                  </Table.Td>
                  <Table.Td>{l.unit || '—'}</Table.Td>
                  <Table.Td ta="right">{money(doc, Number(l.unitCost))}</Table.Td>
                  <Table.Td ta="right">{money(doc, l.value)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="end" p="md">
          <Text size="sm">{t('openingStock.total')}</Text>
          <Text fw={700}>{money(doc, doc.total)}</Text>
        </Group>
      </Paper>
      <Modal
        opened={!!action}
        onClose={() => {
          if (!save.isPending) setAction(null);
        }}
        title={action ? `${t(`openingStock.${action}`)} ${doc.number}?` : ''}
      >
        <Stack>
          {action === 'withdraw' && (
            <Text>{t('openingStock.pendingInfo', { warehouse: doc.warehouse })}</Text>
          )}
          {requiresReason && (
            <TextInput
              required
              label={t('openingStock.reason')}
              value={reason}
              onChange={(e) => setReason(e.currentTarget.value)}
            />
          )}
          {save.isError && <Failure error={save.error} />}
          <Group justify="end">
            <Button
              size="sm"
              h={36}
              radius={8}
              fw={600}
              fz={14}
              variant="default"
              disabled={save.isPending}
              onClick={() => setAction(null)}
            >
              {t('openingStock.return')}
            </Button>
            <Button
              size="sm"
              h={36}
              radius={8}
              fw={600}
              fz={14}
              color={action === 'approve' ? 'primary' : 'red'}
              loading={save.isPending}
              disabled={requiresReason && !reason.trim()}
              onClick={() => action && save.mutate(action)}
            >
              {action && t(`openingStock.${action}`)}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </PageFrame>
  );
}
