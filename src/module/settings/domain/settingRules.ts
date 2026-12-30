import type { CreateTaxPayload } from './settingTypes';

/** Validators return a key of the `settings` namespace (`validation.*`), or null when the value is valid. */
export type SettingValidationKey =
  | 'validation.taxNameRequired'
  | 'validation.taxTypeRequired'
  | 'validation.taxRateRequired'
  | 'validation.taxRateMin'
  | 'validation.paymentMethodNameRequired'
  | 'validation.adminFeeMin'
  | 'validation.feeAccountRequired'
  | 'validation.tagNameRequired'
  | 'validation.tagNameTooLong'
  | 'validation.tagNameComma'
  | 'validation.prefixRequired'
  | 'validation.startNumberMin';

const required = (value: string, key: SettingValidationKey): SettingValidationKey | null =>
  value.trim() ? null : key;

const atLeast = (
  value: number | undefined,
  min: number,
  key: SettingValidationKey
): SettingValidationKey | null => (value === undefined || value < min ? key : null);

export const validateTaxName = (value: string) => required(value, 'validation.taxNameRequired');
export const validateTaxType = (value: string | null | undefined) =>
  value === 'ppn' || value === 'other' ? null : 'validation.taxTypeRequired';
export const validateTaxRate = (
  value: number | string | undefined
): SettingValidationKey | null => {
  if (value === undefined || (typeof value === 'string' && !value.trim())) {
    return 'validation.taxRateRequired';
  }
  const rate = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(rate) && rate >= 0 ? null : 'validation.taxRateMin';
};
export const validatePaymentMethodName = (value: string) =>
  required(value, 'validation.paymentMethodNameRequired');
export const validateAdminFee = (value: number | undefined) =>
  atLeast(value, 0, 'validation.adminFeeMin');
export const validateTagName = (value: string): SettingValidationKey | null => {
  const name = value.trim();
  if (name.length > 40) return 'validation.tagNameTooLong';
  if (name.includes(',')) return 'validation.tagNameComma';
  return required(value, 'validation.tagNameRequired');
};
export const validateNumberFormatPrefix = (value: string) =>
  required(value, 'validation.prefixRequired');
export const validateStartNumber = (value: number | undefined) =>
  atLeast(value, 1, 'validation.startNumberMin');

/** Accounting rule: an admin fee needs an expense account so the journal knows where to debit it. */
export const validateFeeAccount = (
  adminFee: number | undefined,
  feeAccount: string | null | undefined
): SettingValidationKey | null =>
  adminFee && adminFee > 0 && !feeAccount ? 'validation.feeAccountRequired' : null;

/** Document number preview: prefix and suffix joined with a slash, number padded to six digits. */
export const previewNumber = (prefix: string, num: number, suffix: string): string =>
  `${prefix ? `${prefix}/` : ''}${String(num).padStart(6, '0')}${suffix ? `/${suffix}` : ''}`;

export interface TaxFormValues {
  name: string;
  taxType: 'ppn' | 'other' | '';
  rate: number | string;
  dppMode?: 'full' | 'other';
  dppNumerator?: number | string;
  dppDenominator?: number | string;
  salesAccount: string | null;
  purchaseAccount: string | null;
}

/** A tax payload: tax type must be chosen and cleared accounts are sent as null. */
export const buildTaxPayload = (values: TaxFormValues): CreateTaxPayload => {
  const { taxType } = values;
  if (taxType !== 'ppn' && taxType !== 'other') {
    throw new Error('Jenis pajak wajib dipilih sebelum disimpan.');
  }
  if (validateTaxRate(values.rate)) {
    throw new Error('Tarif pajak wajib diisi dengan nilai 0 atau lebih.');
  }
  if (
    values.dppMode === 'other' &&
    (!(Number(values.dppNumerator) > 0) || !(Number(values.dppDenominator) > 0))
  ) {
    throw new Error('Pengali DPP harus lebih besar dari nol.');
  }

  return {
    name: values.name,
    taxType,
    rate: Number(values.rate),
    ...(values.dppMode && {
      dppNumerator: values.dppMode === 'other' ? Number(values.dppNumerator) : 1,
      dppDenominator: values.dppMode === 'other' ? Number(values.dppDenominator) : 1,
    }),
    salesAccount: values.salesAccount || null,
    purchaseAccount: values.purchaseAccount || null,
  };
};
