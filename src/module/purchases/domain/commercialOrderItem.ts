/** Vendor-facing goods on a CBD order; billing uses the order's accounting items instead. */
export interface CommercialOrderItem {
  id: string;
  description: string;
  quantity: number;
  unitName: string | null;
  unitPrice: number;
  amount: number;
  receivedQty: number;
  billedQty: number;
  physicalItemId: string;
  billingItemId: string;
  billingQuantity: number;
}
