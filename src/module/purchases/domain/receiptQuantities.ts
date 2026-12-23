/** Quantities of different units cannot be added into one scalar. */
export const receiptQuantities = (
  items: readonly {
    product: { unitName: string | null } | null;
    receivedQty: number;
    rejectedQty: number;
  }[],
  field: 'receivedQty' | 'rejectedQty'
) => {
  const totals = new Map<string, number>();
  for (const item of items) {
    const unit = item.product?.unitName?.trim() || '—';
    totals.set(unit, (totals.get(unit) ?? 0) + item[field]);
  }
  return (
    [...totals]
      .filter(([, quantity]) => quantity !== 0)
      .map(
        ([unit, quantity]) =>
          `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(quantity)} ${unit}`
      )
      .join(' / ') || '—'
  );
};
