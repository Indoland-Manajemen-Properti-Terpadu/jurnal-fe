import { routes } from '@/router/routes';

const detail = (path: string, id: string) => path.replace(':id', id);

/** Resolve links emitted by the API to routes supported by this frontend. */
export const notificationLink = (link: string): string | null => {
  if (!link.startsWith('/') || link.startsWith('//')) return null;

  const stockTransfer = /^\/stock\/transfers\/([^/?#]+)$/.exec(link);
  if (stockTransfer) return detail(routes.inventory.transferDetail, stockTransfer[1]);

  const purchaseRequest = /^\/purchase\/requests\/([^/?#]+)$/.exec(link);
  if (purchaseRequest) return detail(routes.purchases.requestDetail, purchaseRequest[1]);

  const goodsReceipt = /^\/purchase\/receipts\/([^/?#]+)$/.exec(link);
  if (goodsReceipt) return detail(routes.purchases.receiptDetail, goodsReceipt[1]);

  const paymentRequest = /^\/purchase\/payment-requests\/([^/?#]+)$/.exec(link);
  if (paymentRequest) return detail(routes.purchases.paymentRequestDetail, paymentRequest[1]);

  if (/^\/petty-cash\/(advances|vouchers|counts|reimbursements)\/[^/?#]+$/.test(link)) {
    return routes.pettyCash.main;
  }

  if (/^\/asset-reports\/[^/?#]+$/.test(link)) return routes.assets.needsYou;

  return link;
};
