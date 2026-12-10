import { useState } from 'react';
import { Button, Menu, Tooltip } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconCircleCheck,
  IconCoins,
  IconDots,
  IconEdit,
  IconFileInvoice,
  IconPackageImport,
  IconPrinter,
  IconRepeat,
  IconSend,
  IconX,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import { hasActiveAdvanceBill, receiptBlockReason } from '@/module/purchases/domain/orderAdvance';
import { orderActions } from '@/module/purchases/domain/purchaseActions';
import type { PurchaseOrder } from '@/module/purchases/domain/purchaseDocuments';
import { downloadOrderPdf } from '@/module/purchases/infrastructure/purchaseApi';
import { ReorderDialog } from '@/module/purchases/presentation/components/orders/ReorderDialog';
import { OrderDraftModal } from '@/module/purchases/presentation/components/orders/OrderDraftModal';
import { SendOrderDialog } from '@/module/purchases/presentation/components/orders/SendOrderDialog';
import { saveBlob } from '@/module/purchases/presentation/components/shared/saveBlob';
import { ReasonModal } from '@/module/purchases/presentation/components/shared/ReasonModal';
import { usePurchaseErrorMessage } from '@/module/purchases/presentation/hooks/purchaseErrorMessage';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import {
  useCloseOrder,
  useCancelOrderAdvance,
  useVoidOrder,
} from '@/module/purchases/presentation/hooks/usePurchaseMutations';
import { routes } from '@/router/routes';

type Dialog = 'edit' | 'send' | 'close' | 'void' | 'cancelAdvance' | null;

/** The next step is the only filled button: send a draft, then receive or bill. The rest is secondary. */
export const OrderActionBar = ({ order }: Readonly<{ order: PurchaseOrder }>) => {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const describe = usePurchaseErrorMessage();
  const { can } = usePurchaseAccess();
  const close = useCloseOrder();
  const cancelAdvance = useCancelOrderAdvance();
  const voidOrder = useVoidOrder();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [printing, setPrinting] = useState(false);
  const [reordering, setReordering] = useState(false);

  const actions = orderActions(order);
  const canUpdate = can(PURCHASE_MENU.documents, 'update');
  const canCreate = can(PURCHASE_MENU.documents, 'create');
  const showEdit = actions.edit && canUpdate;
  const showSend = actions.send && canUpdate;
  const showReceive = actions.receive && can(PURCHASE_MENU.receipts, 'create');
  const showBill = actions.bill && canCreate;
  // The advance invoice comes first: its own button while the service allows it.
  const approvalLocked = order.status === 'PENDING_APPROVAL' || order.status === 'REJECTED';
  const showAdvanceBill =
    !approvalLocked && Boolean(order.advanceState?.canCreateBill) && canCreate;
  const blockReason = receiptBlockReason(order);
  const showAdvance = actions.requestAdvance && can(PURCHASE_MENU.paymentRequests, 'create');
  const showClose = actions.close && canUpdate;
  const showVoid = actions.void && can(PURCHASE_MENU.documents, 'delete');
  const showCancelAdvance =
    order.advanceState !== null &&
    order.advanceState.mode === 'BILL' &&
    can(PURCHASE_MENU.advanceCancel, 'delete');
  const advanceBillActive = order.advanceState !== null && hasActiveAdvanceBill(order.advanceState);
  const cancellationApprovalPending =
    order.advanceCancellationApproval?.status === 'PENDING_APPROVAL';
  const showMenu =
    (order.canReorder && canCreate) || showAdvance || showCancelAdvance || showClose || showVoid;
  const closeDialog = () => setDialog(null);

  const print = async () => {
    setPrinting(true);
    try {
      saveBlob(await downloadOrderPdf(order.id), `${order.number}.pdf`);
    } catch (error) {
      notifications.show({ color: 'orange', message: describe(error) });
    } finally {
      setPrinting(false);
    }
  };

  return (
    <>
      {showEdit && (
        <Button
          variant="default"
          radius="md"
          leftSection={<IconEdit size={16} />}
          onClick={() => setDialog('edit')}
        >
          {t('common.edit')}
        </Button>
      )}
      {!approvalLocked && (
        <Button
          variant="default"
          radius="md"
          leftSection={<IconPrinter size={16} />}
          loading={printing}
          onClick={print}
        >
          {t('orders.detail.print')}
        </Button>
      )}
      {showSend && (
        <Button
          variant={order.status === 'DRAFT' ? 'filled' : 'default'}
          radius="md"
          leftSection={<IconSend size={16} />}
          onClick={() => setDialog('send')}
        >
          {order.status === 'DRAFT'
            ? t('orders.detail.send', { label: order.documentLabel })
            : t('orders.detail.resend')}
        </Button>
      )}
      {showBill && (
        <Button
          radius="md"
          leftSection={<IconFileInvoice size={16} />}
          onClick={() => navigate(`${routes.purchases.billAdd}?order=${order.id}`)}
        >
          {t('orders.detail.createBill')}
        </Button>
      )}
      {showAdvanceBill && (
        <Button
          radius="md"
          leftSection={<IconFileInvoice size={16} />}
          onClick={() => navigate(`${routes.purchases.billAdd}?order=${order.id}&advance=1`)}
        >
          {t('orders.detail.createAdvanceBill')}
        </Button>
      )}
      {showReceive && (
        <Tooltip label={blockReason} disabled={!blockReason} multiline w={280} withArrow>
          <span>
            <Button
              radius="md"
              leftSection={<IconPackageImport size={16} />}
              disabled={blockReason !== null}
              onClick={() => navigate(`${routes.purchases.receiptAdd}?order=${order.id}`)}
            >
              {t('orders.detail.receive')}
            </Button>
          </span>
        </Tooltip>
      )}
      {showMenu && (
        <Menu position="bottom-end" withinPortal>
          <Menu.Target>
            <Button variant="default" radius="md" px="xs" aria-label={t('common.more')}>
              <IconDots size={18} />
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            {order.canReorder && canCreate && (
              <Menu.Item leftSection={<IconRepeat size={14} />} onClick={() => setReordering(true)}>
                {t('orders.reorder.menuLabel')}
              </Menu.Item>
            )}
            {showAdvance && (
              <Menu.Item
                leftSection={<IconCoins size={14} />}
                onClick={() => navigate(`${routes.purchases.paymentRequestAdd}?order=${order.id}`)}
              >
                {t('orders.detail.requestAdvance')}
              </Menu.Item>
            )}
            {showCancelAdvance && (
              <>
                <Menu.Item
                  color="red"
                  leftSection={<IconX size={14} />}
                  disabled={advanceBillActive || cancellationApprovalPending}
                  onClick={() => setDialog('cancelAdvance')}
                >
                  {t('orders.detail.dp.cancel')}
                </Menu.Item>
                {(advanceBillActive || cancellationApprovalPending) && (
                  <Menu.Label>
                    {advanceBillActive
                      ? t('orders.detail.dp.cancelAfterVoid')
                      : t('orders.detail.dp.cancelApprovalPending')}
                  </Menu.Label>
                )}
              </>
            )}
            {showClose && (
              <Menu.Item
                leftSection={<IconCircleCheck size={14} />}
                onClick={() => setDialog('close')}
              >
                {t('orders.detail.close', { label: order.documentLabel })}
              </Menu.Item>
            )}
            {showVoid && (
              <Menu.Item
                color="red"
                leftSection={<IconX size={14} />}
                onClick={() => setDialog('void')}
              >
                {t('orders.detail.void', { label: order.documentLabel })}
              </Menu.Item>
            )}
          </Menu.Dropdown>
        </Menu>
      )}

      <OrderDraftModal order={order} opened={dialog === 'edit'} onClose={closeDialog} />
      <ReorderDialog opened={reordering} sourceId={order.id} onClose={() => setReordering(false)} />
      <SendOrderDialog
        order={order}
        opened={dialog === 'send'}
        resend={order.status !== 'DRAFT'}
        onClose={closeDialog}
      />
      <ReasonModal
        opened={dialog === 'close'}
        title={t('orders.detail.closeTitle', { label: order.documentLabel })}
        description={t('orders.detail.closeDescription')}
        confirmLabel={t('orders.detail.close', { label: order.documentLabel })}
        tone="primary"
        label={t('orders.detail.closeNote')}
        loading={close.isPending}
        onClose={closeDialog}
        onConfirm={(note) => close.mutate({ id: order.id, note }, { onSuccess: closeDialog })}
      />
      <ReasonModal
        opened={dialog === 'void'}
        title={t('orders.detail.voidTitle', { label: order.documentLabel })}
        description={t('orders.detail.voidDescription')}
        confirmLabel={t('orders.detail.void', { label: order.documentLabel })}
        loading={voidOrder.isPending}
        onClose={closeDialog}
        onConfirm={(reason) =>
          voidOrder.mutate({ id: order.id, reason }, { onSuccess: closeDialog })
        }
      />
      <ReasonModal
        opened={dialog === 'cancelAdvance'}
        title={t('orders.detail.dp.cancelTitle')}
        description={t('orders.detail.dp.cancelOrderDescription')}
        confirmLabel={t('orders.detail.dp.cancelRequest')}
        label={t('orders.detail.dp.cancelReasonLabel')}
        placeholder={t('orders.detail.dp.cancelReasonPlaceholder')}
        minLength={1}
        maxLength={500}
        loading={cancelAdvance.isPending}
        onClose={closeDialog}
        onConfirm={(reason) =>
          cancelAdvance.mutate({ orderId: order.id, reason }, { onSuccess: closeDialog })
        }
      />
    </>
  );
};
