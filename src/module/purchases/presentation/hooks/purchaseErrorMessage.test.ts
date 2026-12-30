import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/http/apiError';
import { describePurchaseError } from './purchaseErrorMessage';

const translate = (key: string) =>
  ({
    'bills.detail.verifyMissing.vendorInvoiceNumber': 'No. invoice vendor',
    'bills.detail.verifyMissing.vendorInvoiceFile': 'Berkas invoice vendor',
    'bills.detail.verifyMissing.vendorInvoiceTotal': 'Total aktual pada faktur vendor',
    'bills.detail.verifyMissing.taxInvoiceFile': 'Berkas faktur pajak',
    'errors.rejected': 'The action was declined.',
    'errors.forbidden': 'You do not have permission.',
    'errors.validation': 'Check the entered data.',
    'errors.unauthorized': 'Please sign in again.',
    'errors.notFound': 'The record was not found.',
    'errors.network': 'The service could not be reached.',
    'errors.generic': 'Something went wrong.',
    'errors.proformaRequired': 'Upload the vendor proforma.',
  })[key] ?? key;

describe('describePurchaseError', () => {
  it('shows the server summary and bill field messages with readable field names', () => {
    const error = new ApiError({
      kind: 'validation',
      status: 400,
      validationMessage: 'Lengkapi data faktur sebelum diverifikasi: Unggah berkas invoice vendor',
      fieldErrors: [
        { field: 'vendorInvoiceFile', message: 'Unggah berkas invoice vendor' },
        { field: 'taxInvoiceFile', message: 'Unggah berkas faktur pajak karena ada PPN' },
      ],
    });

    expect(describePurchaseError(error, 'id', translate)).toBe(
      'Lengkapi data faktur sebelum diverifikasi: Unggah berkas invoice vendor · Berkas invoice vendor: Unggah berkas invoice vendor · Berkas faktur pajak: Unggah berkas faktur pajak karena ada PPN'
    );
  });

  it('includes field detail carried by a duplicate-invoice 409', () => {
    const error = new ApiError({
      kind: 'domain',
      status: 409,
      serverMessage: 'Nomor invoice vendor yang sama sudah digunakan.',
      fieldErrors: [
        {
          field: 'vendorInvoiceNumber',
          code: 'DUPLICATE_VENDOR_INVOICE',
          message: 'Nomor ini sudah dipakai FKT/2026/12/0043.',
        },
      ],
    });

    expect(describePurchaseError(error, 'id', translate)).toBe(
      'Nomor invoice vendor yang sama sudah digunakan. · No. invoice vendor: Nomor ini sudah dipakai FKT/2026/12/0043.'
    );
  });

  it('keeps server validation details in Indonesian only', () => {
    const error = new ApiError({
      kind: 'domain',
      status: 409,
      serverMessage: 'Nomor invoice vendor yang sama sudah digunakan.',
      fieldErrors: [
        { field: 'vendorInvoiceNumber', message: 'Nomor ini sudah dipakai faktur lain.' },
      ],
    });

    expect(describePurchaseError(error, 'en', translate)).toBe('The action was declined.');
  });
});
