import {
  Badge,
  Button,
  Divider,
  Grid,
  Group,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconBolt,
  IconCalendarEvent,
  IconCashBanknote,
  IconInfoCircle,
  IconUser,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { CashAdvance } from '@/module/cash-advance/domain/cashAdvance';
import { CashAdvanceHistory } from '@/module/cash-advance/presentation/components/CashAdvanceHistory';
import classes from './CashAdvanceDetailPanel.module.css';

interface CashAdvanceDetailPanelProps {
  advance: CashAdvance;
  canVerify: boolean;
  canReturn: boolean;
  canCreatePaymentRequest: boolean;
  actionPending: boolean;
  paymentRequestPending: boolean;
  refundPending: boolean;
  bankOptions: Array<{ value: string; label: string }>;
  depositAccount: string | null;
  paymentSchedule: string;
  refundAmount: number | string;
  setDepositAccount: (value: string | null) => void;
  setPaymentSchedule: (value: string) => void;
  setRefundAmount: (value: number | string) => void;
  onAction: (action: string, body?: Record<string, unknown>) => Promise<void>;
  onCreatePr: (reimbursement?: boolean) => Promise<void>;
  onRefund: () => Promise<void>;
}

const money = (value: number, language: string) =>
  new Intl.NumberFormat(language === 'en' ? 'en-US' : 'id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (value: string, language: string) => {
  if (!value) return '—';
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};

const DetailField = ({ label, value }: { label: string; value: string }) => (
  <div className={classes.detailField}>
    <Text size="sm" c="dimmed">
      {label}
    </Text>
    <Text fw={600} className={classes.detailValue}>
      {value || '—'}
    </Text>
  </div>
);

export const CashAdvanceDetailPanel = ({
  advance,
  canVerify,
  canReturn,
  canCreatePaymentRequest,
  actionPending,
  paymentRequestPending,
  refundPending,
  bankOptions,
  depositAccount,
  paymentSchedule,
  refundAmount,
  setDepositAccount,
  setPaymentSchedule,
  setRefundAmount,
  onAction,
  onCreatePr,
  onRefund,
}: CashAdvanceDetailPanelProps) => {
  const { t, currentLanguage } = useTranslation('cashAdvance');
  const statusColor = advance.overdue
    ? 'red'
    : advance.status === 'CLOSED'
      ? 'green'
      : advance.status === 'CANCELLED'
        ? 'gray'
        : 'blue';

  const metrics = [
    ['disbursed', advance.disbursedAmount],
    ['used', advance.usedAmount],
    ['cashOutstanding', advance.cashOutstanding],
    ['reimbursement', advance.reimbursementOutstanding],
  ] as const;

  const hasAction =
    (advance.canEdit && ['DRAFT', 'RETURNED'].includes(advance.status)) ||
    (advance.status === 'PENDING_VERIFICATION' && (canVerify || canReturn)) ||
    (advance.status === 'APPROVED' && canCreatePaymentRequest) ||
    (['DISBURSED', 'SETTLING'].includes(advance.status) &&
      (advance.cashOutstanding > 0 ||
        (advance.reimbursementOutstanding > 0 && canCreatePaymentRequest) ||
        (advance.cashOutstanding === 0 && advance.reimbursementOutstanding === 0))) ||
    advance.canCancel;

  return (
    <Stack gap="lg">
      <Paper withBorder radius="lg" p={{ base: 'md', sm: 'lg' }}>
        <Stack gap="lg">
          <Group justify="space-between" align="flex-start" wrap="wrap" gap="lg">
            <Group align="flex-start" wrap="nowrap" gap="md" className={classes.headingGroup}>
              <ThemeIcon size={42} radius="md" color="primary" variant="light">
                <IconCashBanknote size={22} />
              </ThemeIcon>
              <Stack gap={4} className={classes.headingText}>
                <Text size="sm" c="dimmed">
                  {t('title')}
                </Text>
                <Title order={3} className={classes.transactionNumber}>
                  {advance.transactionNumber}
                </Title>
                <Text size="sm" c="dimmed" className={classes.purpose}>
                  <Text component="span" fw={600} c="dark.6">
                    {t('detail.purpose')}:
                  </Text>{' '}
                  {advance.purpose || '—'}
                </Text>
              </Stack>
            </Group>

            <Stack align="flex-end" gap={6} className={classes.amountBlock}>
              <Badge color={statusColor} variant="light" radius="sm">
                {advance.overdue ? t('status.OVERDUE') : t(`status.${advance.status}`)}
              </Badge>
              <Text size="sm" c="dimmed">
                {t('amount.requested')}
              </Text>
              <Text fw={700} size="xl" className={classes.mainAmount}>
                {money(advance.requestedAmount, currentLanguage)}
              </Text>
            </Stack>
          </Group>

          <Divider />

          <SimpleGrid cols={{ base: 2, md: 4 }} spacing="sm">
            {metrics.map(([key, amount]) => (
              <Paper key={key} withBorder radius="md" p="sm" className={classes.metric}>
                <Text size="sm" c="dimmed" className={classes.metricLabel}>
                  {t(`amount.${key}`)}
                </Text>
                <Text fw={600} className={classes.metricValue}>
                  {money(Number(amount), currentLanguage)}
                </Text>
              </Paper>
            ))}
          </SimpleGrid>
        </Stack>
      </Paper>

      <Grid gutter="lg" align="flex-start">
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Stack gap="md">
            <Paper withBorder radius="lg" p={{ base: 'md', sm: 'lg' }}>
              <Stack gap="md">
                <Group gap="sm" wrap="nowrap">
                  <ThemeIcon size={34} radius="md" color="primary" variant="light">
                    <IconInfoCircle size={19} />
                  </ThemeIcon>
                  <Text fw={600}>{t('detail.requestInformation')}</Text>
                </Group>
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <DetailField label={t('beneficiary')} value={advance.beneficiary?.name || '—'} />
                  <DetailField
                    label={t('detail.requester')}
                    value={advance.requester?.name || '—'}
                  />
                  <DetailField
                    label={t('detail.requestDate')}
                    value={formatDate(advance.transactionDate, currentLanguage)}
                  />
                  <DetailField
                    label={t('dueDate')}
                    value={formatDate(advance.dueDate, currentLanguage)}
                  />
                </SimpleGrid>
              </Stack>
            </Paper>

            <CashAdvanceHistory events={advance.history} />
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, lg: 4 }} className={classes.actionColumn}>
          <Paper withBorder radius="lg" p={{ base: 'md', sm: 'lg' }}>
            <Stack gap="md">
              <Group gap="sm" wrap="nowrap">
                <ThemeIcon size={34} radius="md" color="primary" variant="light">
                  <IconBolt size={19} />
                </ThemeIcon>
                <Text fw={600}>{t('detail.actions')}</Text>
              </Group>
              <Divider />

              {advance.canEdit && ['DRAFT', 'RETURNED'].includes(advance.status) && (
                <Button loading={actionPending} fullWidth onClick={() => onAction('submit')}>
                  {t('actions.submit')}
                </Button>
              )}

              {advance.status === 'PENDING_VERIFICATION' && (canVerify || canReturn) && (
                <Stack gap="sm">
                  {canVerify && (
                    <Button loading={actionPending} fullWidth onClick={() => onAction('verify')}>
                      {t('actions.verify')}
                    </Button>
                  )}
                  {canReturn && (
                    <Button
                      color="orange"
                      variant="light"
                      fullWidth
                      loading={actionPending}
                      onClick={() => {
                        const reason = window.prompt(t('actions.returnPrompt'));
                        if (reason?.trim()) onAction('return', { reason });
                      }}
                    >
                      {t('actions.return')}
                    </Button>
                  )}
                </Stack>
              )}

              {advance.status === 'APPROVED' && canCreatePaymentRequest && (
                <Stack gap="sm">
                  <Select
                    label={t('form.bankAccount')}
                    placeholder={t('form.bankAccountPlaceholder')}
                    data={bankOptions}
                    value={depositAccount}
                    onChange={setDepositAccount}
                    searchable
                    nothingFoundMessage={t('form.noBankAccounts')}
                  />
                  <TextInput
                    type="date"
                    label={t('form.paymentDate')}
                    value={paymentSchedule}
                    onChange={(event) => setPaymentSchedule(event.currentTarget.value)}
                  />
                  {!depositAccount && (
                    <Text size="xs" c="dimmed">
                      {t('detail.selectAccountHint')}
                    </Text>
                  )}
                  <Button
                    onClick={() => onCreatePr(false)}
                    loading={paymentRequestPending}
                    disabled={!depositAccount}
                    fullWidth
                  >
                    {t('actions.createPayoutPr')}
                  </Button>
                </Stack>
              )}

              {['DISBURSED', 'SETTLING'].includes(advance.status) && (
                <Stack gap="md">
                  {advance.cashOutstanding > 0 && (
                    <Stack gap="sm">
                      <Text fw={600} size="sm">
                        {t('detail.returnFunds')}
                      </Text>
                      <NumberInput
                        label={t('form.refundAmount')}
                        min={0.01}
                        max={advance.cashOutstanding}
                        decimalScale={2}
                        value={refundAmount}
                        onChange={setRefundAmount}
                      />
                      <Select
                        label={t('form.bankAccount')}
                        placeholder={t('form.bankAccountPlaceholder')}
                        data={bankOptions}
                        value={depositAccount}
                        onChange={setDepositAccount}
                        searchable
                        nothingFoundMessage={t('form.noBankAccounts')}
                      />
                      <Button
                        variant="light"
                        loading={refundPending}
                        disabled={!depositAccount || !(Number(refundAmount) > 0)}
                        onClick={onRefund}
                        fullWidth
                      >
                        {t('actions.recordRefund')}
                      </Button>
                    </Stack>
                  )}
                  {advance.reimbursementOutstanding > 0 && canCreatePaymentRequest && (
                    <Stack gap="sm">
                      {advance.cashOutstanding > 0 && <Divider />}
                      <Text fw={600} size="sm">
                        {t('detail.reimburseEmployee')}
                      </Text>
                      <Select
                        label={t('form.bankAccount')}
                        placeholder={t('form.bankAccountPlaceholder')}
                        data={bankOptions}
                        value={depositAccount}
                        onChange={setDepositAccount}
                        searchable
                        nothingFoundMessage={t('form.noBankAccounts')}
                      />
                      <TextInput
                        type="date"
                        label={t('form.paymentDate')}
                        value={paymentSchedule}
                        onChange={(event) => setPaymentSchedule(event.currentTarget.value)}
                      />
                      <Button
                        variant="light"
                        loading={paymentRequestPending}
                        disabled={!depositAccount}
                        onClick={() => onCreatePr(true)}
                        fullWidth
                      >
                        {t('actions.createReimbursementPr')}
                      </Button>
                    </Stack>
                  )}
                  {advance.cashOutstanding === 0 && advance.reimbursementOutstanding === 0 && (
                    <Button
                      color="green"
                      loading={actionPending}
                      onClick={() => onAction('close')}
                      fullWidth
                    >
                      {t('actions.close')}
                    </Button>
                  )}
                </Stack>
              )}

              {advance.canCancel && (
                <>
                  {hasAction && <Divider />}
                  <Button
                    color="red"
                    variant="light"
                    loading={actionPending}
                    fullWidth
                    onClick={() => {
                      const reason = window.prompt(t('actions.cancelPrompt'));
                      if (reason?.trim()) onAction('cancel', { reason });
                    }}
                  >
                    {t('actions.cancel')}
                  </Button>
                </>
              )}

              {!hasAction && (
                <Group gap="sm" wrap="nowrap" align="flex-start">
                  <IconCalendarEvent size={18} />
                  <Text size="sm" c="dimmed">
                    {t('detail.noActions')}
                  </Text>
                </Group>
              )}
            </Stack>
          </Paper>
        </Grid.Col>
      </Grid>
    </Stack>
  );
};
