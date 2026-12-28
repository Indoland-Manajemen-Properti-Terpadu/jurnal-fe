import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  commitPurchaseRequestImport,
  downloadPurchaseRequestImportTemplate,
  previewPurchaseRequestImport,
} from '@/module/purchases/infrastructure/purchaseRequestImportApi';
import { purchaseKeys } from '@/module/purchases/presentation/hooks/purchaseKeys';
import { usePurchaseNotifier } from '@/module/purchases/presentation/hooks/usePurchaseNotifier';
import { usePurchaseScope } from '@/module/purchases/presentation/hooks/usePurchaseScope';

export const usePurchaseRequestImportTemplate = () => {
  const notify = usePurchaseNotifier();
  return useMutation({
    mutationFn: downloadPurchaseRequestImportTemplate,
    onError: notify.failure,
  });
};

export const usePurchaseRequestImportPreview = () => {
  const notify = usePurchaseNotifier();
  return useMutation({
    mutationFn: previewPurchaseRequestImport,
    onError: notify.failure,
  });
};

export const usePurchaseRequestImportCommit = () => {
  const client = useQueryClient();
  const scope = usePurchaseScope();
  const notify = usePurchaseNotifier();
  return useMutation({
    mutationFn: commitPurchaseRequestImport,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: purchaseKeys.all(scope) });
    },
    onError: notify.failure,
  });
};
