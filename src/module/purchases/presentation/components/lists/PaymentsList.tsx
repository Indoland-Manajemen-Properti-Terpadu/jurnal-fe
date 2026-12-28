import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import { PaymentRequestList } from '@/module/purchases/presentation/components/lists/PaymentRequestList';
import { PaymentVoucherList } from '@/module/purchases/presentation/components/lists/PaymentVoucherList';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';

export const PaymentsList = () => {
  const { can } = usePurchaseAccess();
  const canReadRequests =
    can(PURCHASE_MENU.paymentRequests, 'read') || can(PURCHASE_MENU.approvePayment, 'read');
  return canReadRequests ? <PaymentRequestList /> : <PaymentVoucherList />;
};
