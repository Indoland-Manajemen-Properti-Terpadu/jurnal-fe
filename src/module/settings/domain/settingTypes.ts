/** An account the API returns either as an id or as a populated object. */
export type AccountRef = string | { id?: string; name?: string; accountNumber?: string } | null;

export type NegativeNumberFormat = 'parentheses' | 'minus';

export type GeneralSetting = {
  id: string;
  site?: string;
  decimalPrecision: number;
  negativeNumberFormat?: NegativeNumberFormat;
  createdAt?: string;
  updatedAt?: string;
};

export type UpdateGeneralSettingPayload = Partial<
  Pick<GeneralSetting, 'decimalPrecision' | 'negativeNumberFormat'>
>;

export type AccountMappingAccount = {
  id: string;
  name: string;
  accountNumber?: string;
  isArchived?: boolean;
  type?: string;
};

export type AccountMappingItem = {
  id: string;
  site?: string;
  key: string;
  label: string;
  group: 'ar_ap' | 'sales' | 'purchase' | 'inventory' | 'other' | string;
  account?: AccountMappingAccount | null;
};

export type AccountMappingsByGroup = {
  ar_ap?: AccountMappingItem[];
  sales?: AccountMappingItem[];
  purchase?: AccountMappingItem[];
  inventory?: AccountMappingItem[];
  other?: AccountMappingItem[];
  [groupKey: string]: AccountMappingItem[] | undefined;
};

/** The code of a document type the service can number (`invoice`, `paymentRequest`, `stockTransfer`, ...). */
export type NumberFormatType = string;

export type NumberFormat = {
  id: string;
  site?: string;
  type: NumberFormatType;
  prefix: string;
  suffix: string;
  status: 'active' | 'inactive';
  startNumber: number;
  currentNumber: number;
  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateNumberFormatPayload = {
  type: NumberFormatType;
  prefix: string;
  suffix?: string;
  startNumber?: number;
};

export type UpdateNumberFormatPayload = {
  prefix?: string;
  suffix?: string;
  startNumber?: number;
  status?: 'active' | 'inactive';
};

export type PaymentMethod = {
  id: string;
  site?: string;
  name: string;
  adminFee: number;
  external_id?: string;
  isDefault?: boolean;
  defaultAccount?: AccountRef;
  feeAccount?: AccountRef;
  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type CreatePaymentMethodPayload = {
  name: string;
  adminFee?: number;
  defaultAccount?: string | null;
  feeAccount?: string | null;
};

export type UpdatePaymentMethodPayload = {
  name?: string;
  adminFee?: number;
  defaultAccount?: string | null;
  feeAccount?: string | null;
};

export type Tax = {
  id: string;
  site?: unknown;
  name: string;
  /** `pph` remains accepted from legacy API records; new settings use `other`. */
  taxType?: 'ppn' | 'other' | 'pph';
  rate: number;
  dppNumerator?: number;
  dppDenominator?: number;
  isActive?: boolean;
  description?: string | null;
  salesAccount?: AccountRef;
  purchaseAccount?: AccountRef;
  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateTaxPayload = {
  name: string;
  taxType: 'ppn' | 'other';
  rate: number | string;
  dppNumerator?: number;
  dppDenominator?: number;
  isActive?: boolean;
  salesAccount?: string | null;
  purchaseAccount?: string | null;
};

export type UpdateTaxPayload = {
  name?: string;
  taxType?: 'ppn' | 'other';
  rate?: number | string;
  dppNumerator?: number;
  dppDenominator?: number;
  isActive?: boolean;
  salesAccount?: string | null;
  purchaseAccount?: string | null;
};

export type Tag = {
  id: string;
  site?: string;
  name: string;
  color?: string;
  /** Products carrying the tag; the service counts no transactions. */
  productUsageCount?: number;
  deleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type TagListParams = {
  search?: string;
};
