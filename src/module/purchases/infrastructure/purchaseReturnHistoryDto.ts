import type { ActivityLogDto } from '@/module/purchases/infrastructure/purchaseDto';

/** History events returned with a purchase return detail. */
export interface PurchaseReturnHistoryDto extends ActivityLogDto {
  type?: string | null;
  label?: string | null;
  date?: string | null;
  reason?: string | null;
  amount?: number | null;
}
