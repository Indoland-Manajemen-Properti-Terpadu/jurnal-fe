import {
  ActionIcon,
  Anchor,
  Box,
  Button,
  CopyButton,
  Grid,
  Group,
  Loader,
  Menu,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconArrowBackUp,
  IconCheck,
  IconCoin,
  IconDotsVertical,
  IconLink,
  IconNotebook,
  IconPencil,
  IconReceipt2,
  IconTrash,
  IconBan,
  IconCash,
} from '@tabler/icons-react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { EmptyState } from '@/components/EmptyState';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import { formatDate } from '../../domain/saleFormat';
import { allowedReturnActions, returnActions } from '../../domain/saleReturn';
import {
  ReturnDecisionActions,
  ReturnApprovalCard,
} from '../components/returns/ReturnApprovalCard';
import { ReturnCreditCard, ReturnLinesCard } from '../components/returns/ReturnDetailCards';
import {
  ReturnInfoCard,
  ReturnOtherInfoCard,
  ReturnSummaryCard,
} from '../components/returns/ReturnDetailSections';
import { ReturnActivityCard } from '../components/returns/ReturnActivityCard';
import { ReturnStatusBadge } from '../components/returns/ReturnStatusBadge';
import { useReturnActions } from '../hooks/useReturnActions';
import { useReturn } from '../hooks/useReturnQueries';
import { useReturnRights } from '../hooks/useReturnRights';
import { SaleDocumentExportMenu } from '../components/shared/SaleDocumentExportMenu';

export function ReturnDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation('salesReturns');
  const rights = useReturnRights();
  const { data: ret, isLoading, isError, refetch } = useReturn(id);
  const { handlers, dialogs, busy } = useReturnActions({
    onDeleted: () => navigate(routes.sales.returns, { replace: true }),
  });
  const back = () => navigate(routes.sales.returns);
  if (isLoading) {
    return (
      <AppShellLayout>
        <Stack align="center" py={80}>
          <Loader size="sm" />
          <Text size="sm">{t('detail.loading')}</Text>
        </Stack>
      </AppShellLayout>
    );
  }
  if (isError || !ret) {
    return (
      <AppShellLayout>
        <Box p="xl">
          <EmptyState
            title={t('detail.errorTitle')}
            description={t('detail.errorDescription')}
            actionLabel={t('detail.retry')}
            onAction={() => refetch()}
          />
          <Button variant="subtle" onClick={back}>
            {t('detail.backToList')}
          </Button>
        </Box>
      </AppShellLayout>
    );
  }
  const actions = allowedReturnActions(returnActions(ret), rights);
  const rejected = ret.status === 'REJECTED';
  const showCredit =
    ret.status === 'POSTED' &&
    (ret.creditRemaining > 0 ||
      ret.creditUsed > 0 ||
      ret.refundHeld > 0 ||
      ret.refundAmount > 0 ||
      ret.refundRequests.length > 0 ||
      ret.applications.length > 0);
  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <Anchor component="button" type="button" size="sm" c="dimmed" onClick={back}>
            <Group gap={6}>
              <IconArrowLeft size={15} />
              {t('detail.backToReturns')}
            </Group>
          </Anchor>
          <Paper withBorder radius="lg" p="lg">
            <Group justify="space-between" gap="md" wrap="wrap">
              <Group wrap="nowrap" gap="md" style={{ minWidth: 0 }}>
                <ThemeIcon size={52} radius="md">
                  <IconArrowBackUp size={27} />
                </ThemeIcon>
                <Stack gap={4} style={{ minWidth: 0 }}>
                  <Text size="xs" tt="uppercase" fw={700}>
                    {t('detail.documentType')}
                  </Text>
                  <Group gap="sm">
                    <Text component="h1" fz={22} fw={700} style={{ overflowWrap: 'anywhere' }}>
                      {ret.transactionNumber}
                    </Text>
                    <CopyButton value={window.location.href}>
                      {({ copied, copy }) => (
                        <Button
                          variant="subtle"
                          size="compact-sm"
                          leftSection={copied ? <IconCheck size={15} /> : <IconLink size={15} />}
                          onClick={copy}
                        >
                          {t(copied ? 'detail.copied' : 'detail.copyLink')}
                        </Button>
                      )}
                    </CopyButton>
                    <ReturnStatusBadge status={ret.displayStatus} />
                  </Group>
                  <Text size="sm" c="dimmed">
                    {formatDate(ret.transactionDate)}
                  </Text>
                </Stack>
              </Group>
              <Group gap="xs">
                <SaleDocumentExportMenu
                  kind="return"
                  id={ret.id}
                  number={ret.transactionNumber}
                  onPdf={() => handlers.onPdf(ret)}
                />
                {rejected && actions.edit ? (
                  <Button
                    leftSection={<IconPencil size={16} />}
                    onClick={() => handlers.onEdit(ret)}
                  >
                    {t('actions.correct')}
                  </Button>
                ) : (
                  actions.issue && (
                    <Button
                      leftSection={<IconCheck size={16} />}
                      loading={busy}
                      onClick={() => handlers.onIssue(ret)}
                    >
                      {t('actions.issue')}
                    </Button>
                  )
                )}
                <ReturnDecisionActions ret={ret} />
                {actions.applyCredit && (
                  <Button
                    leftSection={<IconCoin size={16} />}
                    onClick={() => handlers.onApplyCredit(ret)}
                  >
                    {t('actions.applyCredit')}
                  </Button>
                )}
                <Menu position="bottom-end" width={230}>
                  <Menu.Target>
                    <ActionIcon variant="default" size="lg" aria-label={t('actions.more')}>
                      <IconDotsVertical size={17} />
                    </ActionIcon>
                  </Menu.Target>
                  <Menu.Dropdown>
                    {ret.sale && (
                      <Menu.Item
                        leftSection={<IconReceipt2 size={16} />}
                        onClick={() => handlers.onViewInvoice(ret)}
                      >
                        {t('actions.sourceInvoice')}
                      </Menu.Item>
                    )}
                    {actions.edit && !rejected && (
                      <Menu.Item
                        leftSection={<IconPencil size={16} />}
                        onClick={() => handlers.onEdit(ret)}
                      >
                        {t('actions.edit')}
                      </Menu.Item>
                    )}
                    {ret.journalId && (
                      <Menu.Item
                        leftSection={<IconNotebook size={16} />}
                        onClick={() =>
                          navigate(
                            routes.journalEntries.detail.replace(
                              ':idTransaction',
                              ret.journalId ?? ''
                            )
                          )
                        }
                      >
                        {t('actions.viewJournal')}
                      </Menu.Item>
                    )}
                    {actions.refund && (
                      <Menu.Item
                        leftSection={<IconCash size={16} />}
                        onClick={() => handlers.onRefund(ret)}
                      >
                        {t('actions.refund')}
                      </Menu.Item>
                    )}
                    {actions.cancelRefund && (
                      <Menu.Item onClick={() => handlers.onCancelRefund(ret)}>
                        {t('actions.cancelRefund')}
                      </Menu.Item>
                    )}
                    {actions.remove && !rejected && (
                      <>
                        <Menu.Divider />
                        <Menu.Item
                          color="red"
                          leftSection={<IconTrash size={16} />}
                          onClick={() => handlers.onDelete(ret)}
                        >
                          {t('actions.remove')}
                        </Menu.Item>
                      </>
                    )}
                    {actions.cancel && (
                      <>
                        <Menu.Divider />
                        <Tooltip
                          label={t('actions.cancelBlocked')}
                          disabled={!actions.cancelBlocked}
                          withArrow
                        >
                          <div>
                            <Menu.Item
                              color="red"
                              disabled={actions.cancelBlocked}
                              leftSection={<IconBan size={16} />}
                              onClick={() => handlers.onCancel(ret)}
                            >
                              {t('actions.cancel')}
                            </Menu.Item>
                          </div>
                        </Tooltip>
                      </>
                    )}
                  </Menu.Dropdown>
                </Menu>
              </Group>
            </Group>
          </Paper>
          <ReturnApprovalCard ret={ret} />
          <Grid gutter="lg" align="flex-start">
            <Grid.Col span={{ base: 12, md: 8 }}>
              <Stack gap="lg">
                <ReturnInfoCard ret={ret} onInvoice={() => handlers.onViewInvoice(ret)} />
                <ReturnLinesCard ret={ret} />
              </Stack>
            </Grid.Col>
            <Grid.Col span={{ base: 12, md: 4 }}>
              <Stack gap="lg">
                <ReturnSummaryCard ret={ret} />
                {showCredit && (
                  <ReturnCreditCard
                    ret={ret}
                    canCancelApplication={actions.cancelApplication}
                    onCancelApplication={(applicationId) => {
                      const application = ret.applications.find(
                        (entry) => entry.id === applicationId
                      );
                      if (application) handlers.onCancelApplication(ret, application);
                    }}
                  />
                )}
                <ReturnActivityCard ret={ret} />
                <ReturnOtherInfoCard ret={ret} />
              </Stack>
            </Grid.Col>
          </Grid>
        </Stack>
      </Box>
      {dialogs}
    </AppShellLayout>
  );
}
export default ReturnDetailPage;
