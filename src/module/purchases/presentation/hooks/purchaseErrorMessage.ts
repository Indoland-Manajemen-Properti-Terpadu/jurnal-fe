import { useCallback } from 'react';
import { useTranslation } from '@/i18n';
import { describeApiError, toApiError } from '@/lib/http/apiError';

type Translate = (key: string) => string;

const billErrorLabels = new Set([
  'vendorInvoiceNumber',
  'vendorInvoiceFile',
  'vendorInvoiceTotal',
  'taxInvoiceFile',
]);

/** A safe sentence for any purchasing failure (see `describeApiError`). */
export const describePurchaseError = (error: unknown, language: string, t: Translate): string => {
  const normalized = toApiError(error);
  const messages = [
    normalized.validationMessage,
    normalized.serverMessage,
    ...normalized.fieldErrors.map((item) => item.message),
  ];
  if (messages.some((message) => /invoice proforma vendor/i.test(message ?? ''))) {
    return t('errors.proformaRequired');
  }
  const billFieldErrors = normalized.fieldErrors.filter(
    (item) => billErrorLabels.has(item.field) && item.message
  );
  if (language === 'id' && billFieldErrors.length > 0) {
    const summary = normalized.validationMessage ?? normalized.serverMessage;
    const details = billFieldErrors.map(
      (item) => `${t(`bills.detail.verifyMissing.${item.field}`)}: ${item.message}`
    );
    return [summary, ...details].filter(Boolean).join(' · ');
  }
  return describeApiError(error, language, {
    rejected: t('errors.rejected'),
    forbidden: t('errors.forbidden'),
    validation: t('errors.validation'),
    unauthorized: t('errors.unauthorized'),
    notFound: t('errors.notFound'),
    network: t('errors.network'),
    generic: t('errors.generic'),
  });
};

export const usePurchaseErrorMessage = () => {
  const { t, currentLanguage } = useTranslation('purchases');
  return useCallback(
    (error: unknown) => describePurchaseError(error, currentLanguage, t),
    [currentLanguage, t]
  );
};
