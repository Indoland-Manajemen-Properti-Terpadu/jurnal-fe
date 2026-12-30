import type {
  PurchaseRequestImportPreview,
  PurchaseRequestImportResult,
} from '@/module/purchases/domain/purchaseRequestImport';
import { PURCHASE_API } from '@/module/purchases/infrastructure/purchaseEndpoints';
import type { ApiEnvelope } from '@/module/purchases/infrastructure/purchaseDto';
import { http } from '@/module/purchases/infrastructure/purchaseHttp';

export interface PurchaseRequestImportCommitInput {
  file: File;
  previewToken: string;
}

export const downloadPurchaseRequestImportTemplate = () =>
  http.blob(PURCHASE_API.requestImportTemplate);

export const previewPurchaseRequestImport = async (
  file: File
): Promise<PurchaseRequestImportPreview> => {
  const form = new FormData();
  form.append('file', file);
  return (
    await http.upload<ApiEnvelope<PurchaseRequestImportPreview>>(
      PURCHASE_API.requestImportPreview,
      form
    )
  ).data;
};

export const commitPurchaseRequestImport = async ({
  file,
  previewToken,
}: PurchaseRequestImportCommitInput): Promise<PurchaseRequestImportResult> => {
  const form = new FormData();
  form.append('file', file);
  form.append('previewToken', previewToken);
  return (
    await http.upload<ApiEnvelope<PurchaseRequestImportResult>>(
      PURCHASE_API.requestImportCommit,
      form
    )
  ).data;
};
