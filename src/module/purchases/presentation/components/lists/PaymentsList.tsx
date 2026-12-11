import { useState } from 'react';
import { SegmentedControl, Stack } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import { PaymentRequestList } from '@/module/purchases/presentation/components/lists/PaymentRequestList';
import { PaymentVoucherList } from '@/module/purchases/presentation/components/lists/PaymentVoucherList';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';

export const PaymentsList = () => {
  const { t } = useTranslation('purchases');
  const { can } = usePurchaseAccess();
  const [selected, setSelected] = useState<'requests' | 'vouchers'>('requests');
  const canReadRequests =
    can(PURCHASE_MENU.paymentRequests, 'read') || can(PURCHASE_MENU.approvePayment, 'read');
  const canReadVouchers =
    can(PURCHASE_MENU.payments, 'read') || can(PURCHASE_MENU.approveVoucher, 'read');
  const active = selected === 'requests' && canReadRequests ? 'requests' : 'vouchers';

  return (
    <Stack gap="lg">
      {canReadRequests && canReadVouchers && (
        <SegmentedControl
          value={active}
          onChange={(value) => setSelected(value as 'requests' | 'vouchers')}
          data={[
            { value: 'requests', label: t('payments.list.requestsTab') },
            { value: 'vouchers', label: t('payments.list.vouchersTab') },
          ]}
          w="fit-content"
        />
      )}
      {active === 'requests' ? <PaymentRequestList /> : <PaymentVoucherList />}
    </Stack>
  );
};
