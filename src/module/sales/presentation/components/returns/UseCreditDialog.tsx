import { useState } from 'react';
import {
  Button,
  Group,
  SegmentedControl,
  Select,
  Stack,
  Text,
  TextInput,
  Textarea,
} from '@mantine/core';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import { formatIDR } from '@/module/sales/domain/saleFormat';
import type { SaleReturn } from '@/module/sales/domain/saleReturn';
import { usePaymentRequestFundingOptions } from '@/module/purchases';
import type {
  ApplyCreditInput,
  RefundInput,
} from '@/module/sales/infrastructure/saleReturnPayloads';
import { useSales } from '../../hooks/useSaleQueries';
import { ApplyCreditDialog } from './ApplyCreditDialog';

interface UseCreditDialogProps {
  ret: SaleReturn;
  initialMode?: CreditMode;
  applying: boolean;
  refunding: boolean;
  onClose: () => void;
  onApply: (input: ApplyCreditInput) => void;
  onRefund: (input: RefundInput) => void;
}

type CreditMode = 'invoice' | 'refund';
const today = () => new Date().toLocaleDateString('en-CA');

/** Refund inputs stay in this modal; invoice payment follows the selected invoice. */
export function UseCreditDialog({
  ret,
  initialMode = 'invoice',
  applying,
  refunding,
  onClose,
  onApply,
  onRefund,
}: Readonly<UseCreditDialogProps>) {
  const { t } = useTranslation('salesReturns');
  const [mode, setMode] = useState<CreditMode>(initialMode);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [invoicePayment, setInvoicePayment] = useState(false);
  const [depositAccount, setDepositAccount] = useState<string | null>(null);
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [paymentSchedule, setPaymentSchedule] = useState(today());
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState<number | ''>(ret.creditRemaining);
  const [requestKey] = useState(() => crypto.randomUUID());
  const refundAmount = typeof amount === 'number' ? amount : 0;
  const funding = usePaymentRequestFundingOptions(refundAmount, mode === 'refund');
  const fundingAccounts = funding.data?.accounts ?? [];
  const selectedFunding = fundingAccounts.find((option) => option.account.id === depositAccount);
  const invoices = useSales({
    paymentStatus: ['UNPAID', 'OVERDUE'],
    customerId: ret.customer?.id,
    limit: 100,
  });
  const openInvoices = (invoices.data?.items ?? []).filter(
    (invoice) => invoice.remainingAmount > 0
  );
  const selectedInvoice = openInvoices.find((invoice) => invoice.id === invoiceId);
  const earliestDay = (ret.transactionDate ?? '').slice(0, 10);
  const refundReady = Boolean(
    selectedFunding?.sufficient &&
    bankName.trim() &&
    accountNumber.trim() &&
    accountHolder.trim() &&
    paymentSchedule &&
    paymentSchedule >= earliestDay &&
    reason.trim() &&
    refundAmount > 0 &&
    refundAmount <= ret.creditRemaining
  );

  if (invoicePayment && selectedInvoice) {
    return (
      <ApplyCreditDialog
        ret={ret}
        invoice={selectedInvoice}
        loading={applying}
        onClose={onClose}
        onSubmit={onApply}
      />
    );
  }

  return (
    <ModalFrame
      opened
      onClose={onClose}
      size={580}
      title={t('creditUse.title')}
      description={t('creditUse.subtitle', {
        customer: ret.customer?.displayName ?? '',
        number: ret.transactionNumber,
      })}
      footer={
        <>
          <Button variant="default" onClick={onClose} disabled={refunding}>
            {t('creditUse.cancel')}
          </Button>
          {mode === 'invoice' ? (
            <Button
              color="primary"
              disabled={!selectedInvoice}
              onClick={() => setInvoicePayment(true)}
            >
              {t('creditUse.continue')}
            </Button>
          ) : (
            <Button
              color="primary"
              loading={refunding}
              disabled={!refundReady}
              onClick={() =>
                depositAccount &&
                onRefund({
                  requestKey,
                  depositAccount,
                  paymentSchedule,
                  recipientBank: { bankName, accountNumber, accountHolder },
                  reason,
                  amount: refundAmount,
                })
              }
            >
              {t('refund.submit')}
            </Button>
          )}
        </>
      }
    >
      <Stack gap="md">
        <Group justify="space-between" gap="sm">
          <Text size="sm">{t('creditUse.available')}</Text>
          <Text fw={700} c="primary.9" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatIDR(ret.creditRemaining)}
          </Text>
        </Group>
        <SegmentedControl
          fullWidth
          value={mode}
          onChange={(value) => setMode(value as CreditMode)}
          data={[
            { value: 'invoice', label: t('creditUse.invoice') },
            { value: 'refund', label: t('creditUse.refund') },
          ]}
        />
        {mode === 'invoice' ? (
          <>
            <Text size="sm" c="dimmed">
              {openInvoices.length ? t('creditUse.invoiceAvailable') : t('creditUse.invoiceEmpty')}
            </Text>
            <Select
              label={t('apply.invoice')}
              placeholder={t('apply.invoicePlaceholder')}
              data={openInvoices.map((invoice) => ({
                value: invoice.id,
                label: t('apply.invoiceOption', {
                  number: invoice.transactionNumber,
                  remaining: formatIDR(invoice.remainingAmount),
                }),
              }))}
              value={invoiceId}
              onChange={setInvoiceId}
              searchable
              nothingFoundMessage={t('apply.invoiceEmpty')}
            />
            {invoices.isError && (
              <Button variant="subtle" size="xs" onClick={() => invoices.refetch()}>
                {t('detail.retry')}
              </Button>
            )}
          </>
        ) : (
          <>
            <Text size="sm" c="dimmed">
              {t('creditUse.refundHint')}
            </Text>
            <Select
              label={t('refund.account')}
              placeholder={t('refund.accountPlaceholder')}
              data={fundingAccounts.map(({ account }) => ({
                value: account.id,
                label: `${account.accountNumber || '—'} · ${account.name}`,
              }))}
              value={depositAccount}
              onChange={setDepositAccount}
              searchable
              disabled={funding.isPending || refundAmount <= 0}
            />
            {funding.isError && (
              <Text size="sm" c="red.7">
                {t('refund.fundingLoadFailed')}
              </Text>
            )}
            {selectedFunding && (
              <Text size="sm" c={selectedFunding.sufficient ? 'dimmed' : 'red.7'}>
                {t('refund.fundingBalance', { balance: formatIDR(selectedFunding.balance) })}
                {!selectedFunding.sufficient &&
                  ` · ${t('refund.fundingShortage', { shortage: formatIDR(selectedFunding.shortage) })}`}
              </Text>
            )}
            <TextInput
              label={t('refund.bankName')}
              value={bankName}
              onChange={(event) => setBankName(event.currentTarget.value)}
            />
            <TextInput
              label={t('refund.accountNumber')}
              value={accountNumber}
              onChange={(event) => setAccountNumber(event.currentTarget.value)}
            />
            <TextInput
              label={t('refund.accountHolder')}
              value={accountHolder}
              onChange={(event) => setAccountHolder(event.currentTarget.value)}
            />
            <TextInput
              type="date"
              label={t('refund.schedule')}
              value={paymentSchedule}
              min={earliestDay}
              onChange={(event) => setPaymentSchedule(event.currentTarget.value)}
            />
            <Textarea
              label={t('refund.reason')}
              value={reason}
              onChange={(event) => setReason(event.currentTarget.value)}
              minRows={2}
            />
            <NumberInput
              label={t('refund.amount')}
              value={amount}
              min={0}
              max={ret.creditRemaining}
              decimalScale={2}
              thousandSeparator="."
              decimalSeparator=","
              onChange={(value) => setAmount(typeof value === 'number' ? value : '')}
            />
            <Text size="xs" c="dimmed">
              {t('refund.processingHint')}
            </Text>
          </>
        )}
      </Stack>
    </ModalFrame>
  );
}
