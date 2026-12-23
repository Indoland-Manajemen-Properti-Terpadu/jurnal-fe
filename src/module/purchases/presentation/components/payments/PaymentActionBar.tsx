import { useState } from 'react';
import { Button, Menu } from '@mantine/core';
import { IconCash, IconDots, IconSend, IconCheck, IconX } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import { voucherActions } from '@/module/purchases/domain/purchaseActions';
import type { PaymentVoucher } from '@/module/purchases/domain/purchaseDocuments';
import { PayDialog } from '@/module/purchases/presentation/components/payments/PayDialog';
import { ReasonModal } from '@/module/purchases/presentation/components/shared/ReasonModal';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import {
  useIssuePayment,
  useSubmitPayment,
  useVoidPayment,
} from '@/module/purchases/presentation/hooks/usePurchaseMutations';

/** Submit, issue, or pay a voucher according to its current status and the site approval rule. */
export const PaymentActionBar = ({ doc }: Readonly<{ doc: PaymentVoucher }>) => {
  const { t } = useTranslation('purchases');
  const { can } = usePurchaseAccess();
  const voidVoucher = useVoidPayment();
  const submitVoucher = useSubmitPayment();
  const issueVoucher = useIssuePayment();
  const [paying, setPaying] = useState(false);
  const [voiding, setVoiding] = useState(false);

  const actions = voucherActions(doc);
  const showPay = actions.pay && can(PURCHASE_MENU.payments, 'update');
  const showSubmit = actions.submit && can(PURCHASE_MENU.payments, 'update');
  const showIssue = actions.issue && can(PURCHASE_MENU.payments, 'update');
  const showVoid = actions.void && can(PURCHASE_MENU.payments, 'delete');

  return (
    <>
      {showSubmit && (
        <Button
          radius="md"
          leftSection={<IconSend size={16} />}
          loading={submitVoucher.isPending}
          onClick={() => submitVoucher.mutate({ id: doc.id })}
        >
          {t('payments.detail.submit')}
        </Button>
      )}
      {showIssue && (
        <Button
          radius="md"
          leftSection={<IconCheck size={16} />}
          loading={issueVoucher.isPending}
          onClick={() => issueVoucher.mutate({ id: doc.id })}
        >
          {t('payments.detail.issue')}
        </Button>
      )}
      {showPay && (
        <Button radius="md" leftSection={<IconCash size={16} />} onClick={() => setPaying(true)}>
          {t('payments.detail.pay')}
        </Button>
      )}
      {showVoid && (
        <Menu position="bottom-end" withinPortal>
          <Menu.Target>
            <Button variant="default" radius="md" px="xs" aria-label={t('common.more')}>
              <IconDots size={18} />
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            {showVoid && (
              <Menu.Item
                color="red"
                leftSection={<IconX size={14} />}
                onClick={() => setVoiding(true)}
              >
                {t('payments.detail.void')}
              </Menu.Item>
            )}
          </Menu.Dropdown>
        </Menu>
      )}
      {paying && <PayDialog doc={doc} opened onClose={() => setPaying(false)} />}
      <ReasonModal
        opened={voiding}
        title={t('payments.detail.voidTitle')}
        description={
          doc.status === 'PAID'
            ? t('payments.detail.voidDescriptionPaid')
            : t('payments.detail.voidDescription')
        }
        confirmLabel={t('payments.detail.void')}
        loading={voidVoucher.isPending}
        onClose={() => setVoiding(false)}
        onConfirm={(reason) =>
          voidVoucher.mutate({ id: doc.id, reason }, { onSuccess: () => setVoiding(false) })
        }
      />
    </>
  );
};
