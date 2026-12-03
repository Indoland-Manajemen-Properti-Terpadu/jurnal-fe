import { useState } from 'react';
import { Button, Group } from '@mantine/core';
import { IconCheck, IconPencil, IconSend, IconX } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import type {
  PettyCashFund,
  PettyCashVoucherRecord,
} from '@/module/petty-cash/domain/pettyCashEntities';
import {
  VoucherActionDialog,
  type VoucherDialogKind,
} from '@/module/petty-cash/presentation/components/VoucherActionDialog';
import { useAllowedVoucherActions } from '@/module/petty-cash/presentation/hooks/useAllowedVoucherActions';
import { useVoucherDecision } from '@/module/petty-cash/presentation/hooks/useVoucherMutations';

interface Props {
  voucher: PettyCashVoucherRecord;
  fund: PettyCashFund;
  onChanged?: () => void;
}

/**
 * Actions offered for one voucher: only those its status allows, the user's menu rights cover, and
 * segregation of duties permits (a creator cannot approve their own voucher unless the fund allows it).
 */
export function VoucherActions({ voucher, fund, onChanged }: Readonly<Props>) {
  const { t } = useTranslation('pettyCash');
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<VoucherDialogKind | null>(null);

  const submit = useVoucherDecision(voucher.id, 'submit');
  const approve = useVoucherDecision(voucher.id, 'approve');
  const reject = useVoucherDecision(voucher.id, 'reject');
  const voidVoucher = useVoucherDecision(voucher.id, 'void');
  const financeVerify = useVoucherDecision(voucher.id, 'financeVerify');
  const financeReturn = useVoucherDecision(voucher.id, 'financeReturn');

  const allowed = useAllowedVoucherActions(voucher, fund);
  const has = (action: (typeof allowed)[number]) => allowed.includes(action);
  const busy =
    submit.isPending ||
    approve.isPending ||
    reject.isPending ||
    voidVoucher.isPending ||
    financeVerify.isPending ||
    financeReturn.isPending;

  const run = (mutation: typeof approve, reason?: string, pphDeclaration?: 'NOT_REQUIRED') =>
    mutation.mutate(
      { reason, pphDeclaration },
      {
        onSuccess: () => {
          setDialog(null);
          onChanged?.();
        },
      }
    );

  const confirm = (reason?: string) => {
    if (dialog === 'approve') run(approve);
    if (dialog === 'reject') run(reject, reason);
    if (dialog === 'void') run(voidVoucher, reason);
    if (dialog === 'financeVerify') run(financeVerify);
    if (dialog === 'financeReturn') run(financeReturn, reason);
  };

  const dialogLoading =
    (dialog === 'approve' && approve.isPending) ||
    (dialog === 'reject' && reject.isPending) ||
    (dialog === 'void' && voidVoucher.isPending) ||
    (dialog === 'financeVerify' && financeVerify.isPending) ||
    (dialog === 'financeReturn' && financeReturn.isPending);

  const canSubmit = has('submit') && voucher.pphDeclaration === 'NOT_REQUIRED';
  const decisions = allowed.filter(
    (action) => !action.endsWith('Attachment') && (action !== 'submit' || canSubmit)
  );
  if (decisions.length === 0) return null;

  return (
    <>
      <Group gap="sm" wrap="wrap">
        {canSubmit && (
          <Button
            leftSection={<IconSend size={16} />}
            loading={submit.isPending}
            disabled={busy}
            onClick={() => run(submit, undefined, 'NOT_REQUIRED')}
          >
            {t('actions.submit')}
          </Button>
        )}
        {has('approve') && (
          <Button
            leftSection={<IconCheck size={16} />}
            disabled={busy}
            onClick={() => setDialog('approve')}
          >
            {t('actions.approve')}
          </Button>
        )}
        {has('financeVerify') && (
          <Button
            leftSection={<IconCheck size={16} />}
            disabled={busy}
            onClick={() => setDialog('financeVerify')}
          >
            {t('actions.financeVerify')}
          </Button>
        )}
        {has('edit') && (
          <Button
            variant="default"
            leftSection={<IconPencil size={16} />}
            disabled={busy}
            onClick={() =>
              navigate(
                routes.pettyCash.voucherEdit
                  .replace(':fundId', fund.id)
                  .replace(':voucherId', voucher.id)
              )
            }
          >
            {t('actions.edit')}
          </Button>
        )}
        {has('reject') && (
          <Button
            variant="default"
            color="red"
            leftSection={<IconX size={16} />}
            disabled={busy}
            onClick={() => setDialog('reject')}
          >
            {t('actions.reject')}
          </Button>
        )}
        {has('financeReturn') && (
          <Button
            variant="default"
            color="red"
            leftSection={<IconX size={16} />}
            disabled={busy}
            onClick={() => setDialog('financeReturn')}
          >
            {t('actions.financeReturn')}
          </Button>
        )}
        {has('void') && (
          <Button variant="subtle" color="red" disabled={busy} onClick={() => setDialog('void')}>
            {t('actions.void')}
          </Button>
        )}
      </Group>
      <VoucherActionDialog
        kind={dialog}
        voucherNumber={voucher.voucherNumber}
        loading={Boolean(dialogLoading)}
        onClose={() => setDialog(null)}
        onConfirm={confirm}
      />
    </>
  );
}
