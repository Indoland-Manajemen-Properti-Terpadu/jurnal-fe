import { Button } from '@mantine/core';
import { IconDeviceFloppy, IconSend } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { formatCurrency } from '@/utils/formatCurrency';
import type { PettyCashFund } from '@/module/petty-cash/domain/pettyCashEntities';
import { attachmentRequired, cashCheck } from '@/module/petty-cash/domain/voucherForm';
import type { AmountRow } from '@/module/petty-cash/presentation/components/DetailKit';
import { FormSummaryCard } from '@/module/petty-cash/presentation/components/FormSummaryCard';

interface Props {
  fund: PettyCashFund;
  net: number;
  hasAttachment: boolean;
  pending: boolean;
  showIssues: boolean;
  onCancel: () => void;
  onSaveDraft: () => void;
  onSubmit: () => void;
}

const money = (amount: number) => formatCurrency(amount, false);

/** Live effect of the voucher on the fund, and the two ways to save it. Server figures stay authoritative. */
export function VoucherFormSummary({
  fund,
  net,
  hasAttachment,
  pending,
  showIssues,
  onCancel,
  onSaveDraft,
  onSubmit,
}: Readonly<Props>) {
  const { t } = useTranslation('pettyCash');
  const cash = cashCheck(net, fund.balance.availableCash);
  const needsReceipt = attachmentRequired(net, fund.settings.attachmentRequiredThreshold);
  const receiptMissing = needsReceipt && !hasAttachment;

  const rows: AmountRow[] = [
    { label: t('form.fund'), value: `${fund.code} · ${fund.name}` },
    { label: t('form.availableCash'), value: money(fund.balance.availableCash) },
    { label: t('form.net'), value: money(net), total: true },
    ...(net > 0 && !cash.exceeds
      ? [
          {
            label: t('form.remaining'),
            value: money(cash.remaining),
          },
        ]
      : []),
  ];

  const notes = [t('form.taxNote'), t('form.serverThresholdNote')];
  if (cash.exceeds) notes.push(t('form.exceedsBody'));
  if (fund.settings.voucherApprovalThreshold === 0) notes.push(t('form.zeroApprovalThreshold'));
  if (fund.settings.attachmentRequiredThreshold === 0) {
    notes.push(t('form.zeroAttachmentThreshold'));
  }
  if (typeof fund.settings.voucherDailyRecipientLimit === 'number') {
    notes.push(
      t('form.dailyLimitServerNote', {
        limit: money(fund.settings.voucherDailyRecipientLimit),
      })
    );
  }

  let issuesText: string | undefined;
  if (cash.exceeds) issuesText = t('form.exceedsTitle');
  else if (showIssues) issuesText = t('form.fixIssues');

  return (
    <FormSummaryCard
      title={t('form.summaryTitle')}
      rows={rows}
      notes={notes}
      status={
        receiptMissing
          ? {
              tone: 'warning',
              text: t('form.attachmentNeeded', {
                threshold: money(fund.settings.attachmentRequiredThreshold),
              }),
            }
          : undefined
      }
      issuesText={issuesText}
    >
      <Button
        leftSection={<IconSend size={16} />}
        loading={pending}
        disabled={cash.exceeds || receiptMissing}
        onClick={onSubmit}
        fullWidth
      >
        {t('form.submit')}
      </Button>
      <Button
        variant="default"
        leftSection={<IconDeviceFloppy size={16} />}
        disabled={pending}
        onClick={onSaveDraft}
        fullWidth
      >
        {t('form.saveDraft')}
      </Button>
      <Button variant="subtle" color="gray" disabled={pending} onClick={onCancel} fullWidth>
        {t('form.cancel')}
      </Button>
    </FormSummaryCard>
  );
}
