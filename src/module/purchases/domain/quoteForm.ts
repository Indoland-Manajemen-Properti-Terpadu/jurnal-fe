import { sumMinor, toMinor } from '@/lib/money/money';
import type {
  MaintenanceUnit,
  PaymentTermOption,
  PeriodUnit,
} from '@/module/purchases/domain/purchaseCommon';
import type {
  DiscountMode,
  Quote,
  QuoteInput,
  QuoteScores,
  ScoreKey,
  TermOverridesInput,
} from '@/module/purchases/domain/procurement';
import {
  addDays,
  composeWarranty,
  QUOTE_VALID_DAYS,
  warrantyFields,
  type WarrantyUnit,
} from '@/module/purchases/domain/quoteDefaults';
import type { RequestItem } from '@/module/purchases/domain/purchaseRequest';

/** Lengths the service accepts; a longer value is refused with a 400. */
export const QUOTE_LIMITS = {
  number: 100,
  warranty: 100,
  specification: 1000,
} as const;

export const SCORE_KEYS: ScoreKey[] = ['price', 'spec', 'delivery', 'term'];

export interface QuoteFormLine {
  requestItemId: string;
  /** What the line asks for, shown beside its price. */
  label: string;
  quantity: number;
  unitName: string;
  unitPrice: number | '';
  /** Blank means the quoted price stands. */
  finalPrice: number | '';
  specification: string;
  taxId: string;
  taxIds?: string[];
  taxNames?: string[];
}

export interface QuoteFormValues {
  /** Set while editing a saved quote. */
  id?: string;
  vendorId: string;
  vendorName: string;
  number: string;
  validUntil: string;
  description: string;
  /** The warranty is a whole number and a unit; an older free-text warranty is kept apart. */
  warrantyValue: number | '';
  warrantyUnit: WarrantyUnit;
  warrantyLegacy: string;
  leadDays: number | '';
  paymentTermId: string;
  advancePercent: number | '';
  installments: number | '';
  /** One percent per installment; empty while the split is even or not asked for. */
  installmentPercents: (number | '')[];
  dueDays: number | '';
  periods: number | '';
  /** How often a recurring term bills; empty for any other term. */
  periodUnit: PeriodUnit | '';
  retentionPercent: number | '';
  maintenanceDuration: number | '';
  maintenanceUnit: MaintenanceUnit;
  withReceipt: boolean;
  isPriceIncludeTax: boolean;
  discountType: DiscountMode;
  discountValue: number | '';
  shippingAmount: number | '';
  lines: QuoteFormLine[];
  scores: QuoteScores;
}

export type QuoteFormIssue =
  | 'vendorRequired'
  | 'numberRequired'
  | 'numberTooLong'
  | 'validUntilRequired'
  | 'warrantyInvalid'
  | 'warrantyTooLong'
  | 'leadDaysInvalid'
  | 'termRequired'
  | 'advanceRange'
  | 'installmentsMin'
  | 'percentsSum'
  | 'dueDaysInvalid'
  | 'periodsMin'
  | 'retentionRange'
  | 'maintenanceInvalid'
  | 'discountTooHigh'
  | 'discountPercentRange'
  | 'amountNegative'
  | 'filesRequired';

export interface QuoteFormErrors {
  fields: Partial<Record<keyof QuoteFormValues, QuoteFormIssue>>;
  /** By request item id. */
  lines: Record<
    string,
    {
      unitPrice?: 'priceRequired';
      finalPrice?: 'negative';
      specification?: 'tooLong';
    }
  >;
}

/** The smallest number of installments the service accepts. */
export const MIN_INSTALLMENTS = 2;
export const MIN_PERIODS = 2;

const EMPTY_SCORES: QuoteScores = { price: null, spec: null, delivery: null, term: null };

/** An empty form for a new quote; the service lists one line per request item. */
export const emptyQuoteForm = (items: RequestItem[], today = ''): QuoteFormValues => ({
  vendorId: '',
  vendorName: '',
  number: '',
  validUntil: today ? addDays(today, QUOTE_VALID_DAYS) : '',
  description: '',
  warrantyValue: '',
  warrantyUnit: 'month',
  warrantyLegacy: '',
  leadDays: '',
  paymentTermId: '',
  advancePercent: '',
  installments: '',
  installmentPercents: [],
  dueDays: '',
  periods: '',
  periodUnit: '',
  retentionPercent: '',
  maintenanceDuration: '',
  maintenanceUnit: 'month',
  withReceipt: true,
  isPriceIncludeTax: false,
  discountType: 'nominal',
  discountValue: 0,
  shippingAmount: 0,
  lines: items.map((item) => ({
    requestItemId: item.id,
    label: item.product?.name ?? item.description,
    quantity: item.quantity,
    unitName: item.unit?.name ?? '',
    unitPrice: '',
    finalPrice: '',
    specification: '',
    taxId: '',
  })),
  scores: { ...EMPTY_SCORES },
});

/** A saved quote opened for editing. A line the request has but the quote lacks starts empty. */
export const quoteToForm = (quote: Quote, items: RequestItem[]): QuoteFormValues => {
  const { term } = quote;
  return {
    ...emptyQuoteForm(items),
    id: quote.id,
    vendorId: quote.vendor.id,
    vendorName: quote.vendor.name,
    number: quote.number,
    validUntil: quote.validUntil ?? '',
    description: quote.description,
    ...warrantyFields(quote.warranty),
    leadDays: quote.leadDays ?? '',
    paymentTermId: quote.paymentTermId,
    advancePercent: term && term.advanceType === 'partial' ? term.advancePercent : '',
    installments: term?.installments ?? '',
    installmentPercents: term ? term.installmentPercents : [],
    dueDays: term?.dueDays ?? '',
    periods: term?.periods ?? '',
    periodUnit: term?.periodUnit ?? '',
    retentionPercent: term && term.hasRetention ? term.retentionPercent : '',
    maintenanceDuration: term && term.hasRetention ? term.maintenanceDuration : '',
    maintenanceUnit: term && term.hasRetention ? term.maintenanceUnit : 'month',
    withReceipt: quote.withReceipt,
    isPriceIncludeTax: quote.isPriceIncludeTax,
    discountType: quote.discountType,
    discountValue: quote.discountValue,
    shippingAmount: quote.shippingAmount,
    lines: items.map((item) => {
      const line = quote.lines.find((candidate) => candidate.requestItemId === item.id);
      return {
        requestItemId: item.id,
        label: item.product?.name ?? item.description,
        quantity: item.quantity,
        unitName: item.unit?.name ?? '',
        unitPrice: line ? line.unitPrice : '',
        finalPrice: line?.finalPrice ?? '',
        specification: line?.specification ?? '',
        taxId: line?.taxId ?? '',
        taxIds: line?.taxIds ?? (line?.taxId ? [line.taxId] : []),
        taxNames: line?.taxNames ?? (line?.taxName ? [line.taxName] : []),
      };
    }),
    scores: { ...quote.scores },
  };
};

/** The default values of a term, applied when the person picks it (an override can follow). */
export const withTermDefaults = (
  values: QuoteFormValues,
  term: PaymentTermOption | undefined
): QuoteFormValues => ({
  ...values,
  paymentTermId: term?.id ?? '',
  advancePercent: term?.advanceType === 'partial' ? (term.defaultAdvancePercent ?? '') : '',
  installments: term?.billingSplit === 'milestone' ? (term.defaultInstallments ?? '') : '',
  installmentPercents: [],
  periods: term?.billingSplit === 'recurring' ? (term.defaultPeriods ?? '') : '',
  periodUnit: term?.billingSplit === 'recurring' ? term.periodUnit : '',
  dueDays: term?.hasDueTerm ? (term.defaultDueDays ?? '') : '',
  retentionPercent: term?.hasRetention ? (term.defaultRetentionPercent ?? '') : '',
  maintenanceDuration: term?.hasRetention ? (term.defaultMaintenanceDuration ?? '') : '',
  maintenanceUnit: term?.hasRetention ? term.defaultMaintenanceUnit : 'month',
});

/** Which override fields the picked term has: the mechanism decides, as on the settings screen. */
export const termFields = (term: PaymentTermOption | undefined) => ({
  advance: term?.advanceType === 'partial',
  installments: term?.billingSplit === 'milestone',
  periods: term?.billingSplit === 'recurring',
  due: Boolean(term?.hasDueTerm),
  retention: Boolean(term?.hasRetention),
});

export const isNumber = (value: number | ''): value is number =>
  value !== '' && Number.isFinite(value);

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** A price with more than two decimals is rounded to the cent for this check. */
export const safeMinor = (amount: number): number => {
  try {
    return toMinor(amount);
  } catch {
    return Math.round(amount * 100);
  }
};

/**
 * The quoted lines at their prices, in minor units, to catch a discount above what is being bought.
 * An estimate for the check only: the service computes the amounts that count and the screen shows those.
 */
export const linesSubtotalMinor = (lines: QuoteFormLine[]): number =>
  sumMinor(
    lines.map((line) =>
      isNumber(line.unitPrice) ? Math.round(safeMinor(line.unitPrice) * line.quantity) : 0
    )
  );

/** Checks the quote the way the service does, plus what a usable quote needs. */
export const validateQuoteForm = (
  values: QuoteFormValues,
  term: PaymentTermOption | undefined,
  options: { filesMissing: boolean }
): QuoteFormErrors => {
  const fields: QuoteFormErrors['fields'] = {};
  const lines: QuoteFormErrors['lines'] = {};
  const fieldsOfTerm = termFields(term);

  if (!values.vendorId) fields.vendorId = 'vendorRequired';
  const number = values.number.trim();
  if (!number) fields.number = 'numberRequired';
  else if (number.length > QUOTE_LIMITS.number) fields.number = 'numberTooLong';
  if (!values.validUntil) fields.validUntil = 'validUntilRequired';
  if (
    values.warrantyValue !== '' &&
    (!isNumber(values.warrantyValue) ||
      !Number.isInteger(values.warrantyValue) ||
      values.warrantyValue < 1)
  ) {
    fields.warrantyValue = 'warrantyInvalid';
  }
  if (composeWarranty(values).length > QUOTE_LIMITS.warranty) {
    fields.warrantyLegacy = 'warrantyTooLong';
  }
  if (!isNumber(values.leadDays) || values.leadDays < 0 || !Number.isInteger(values.leadDays)) {
    fields.leadDays = 'leadDaysInvalid';
  }
  if (!values.paymentTermId) fields.paymentTermId = 'termRequired';

  if (fieldsOfTerm.advance) {
    const advance = values.advancePercent;
    if (!isNumber(advance) || advance < 1 || advance > 99) fields.advancePercent = 'advanceRange';
  }
  if (fieldsOfTerm.installments) {
    const { installments } = values;
    if (
      !isNumber(installments) ||
      !Number.isInteger(installments) ||
      installments < MIN_INSTALLMENTS
    ) {
      fields.installments = 'installmentsMin';
    } else if (values.installmentPercents.length > 0) {
      const percents = values.installmentPercents;
      const valid =
        percents.length === installments &&
        percents.every((percent) => isNumber(percent) && percent > 0) &&
        Math.abs(sum(percents as number[]) - 100) < 0.005;
      if (!valid) fields.installmentPercents = 'percentsSum';
    }
  }
  if (fieldsOfTerm.periods) {
    const { periods } = values;
    if (!isNumber(periods) || !Number.isInteger(periods) || periods < MIN_PERIODS) {
      fields.periods = 'periodsMin';
    }
  }
  if (fieldsOfTerm.due) {
    const { dueDays } = values;
    if (!isNumber(dueDays) || dueDays < 0 || !Number.isInteger(dueDays)) {
      fields.dueDays = 'dueDaysInvalid';
    }
  }
  if (fieldsOfTerm.retention) {
    const { retentionPercent, maintenanceDuration } = values;
    if (!isNumber(retentionPercent) || retentionPercent < 0 || retentionPercent >= 100) {
      fields.retentionPercent = 'retentionRange';
    }
    if (
      !isNumber(maintenanceDuration) ||
      maintenanceDuration < 0 ||
      !Number.isInteger(maintenanceDuration)
    ) {
      fields.maintenanceDuration = 'maintenanceInvalid';
    }
  }

  const discount = isNumber(values.discountValue) ? values.discountValue : 0;
  const shipping = isNumber(values.shippingAmount) ? values.shippingAmount : 0;
  if (discount < 0) fields.discountValue = 'amountNegative';
  else if (values.discountType === 'percentage') {
    if (discount > 100) fields.discountValue = 'discountPercentRange';
  } else if (safeMinor(discount) > linesSubtotalMinor(values.lines)) {
    fields.discountValue = 'discountTooHigh';
  }
  if (shipping < 0) fields.shippingAmount = 'amountNegative';

  values.lines.forEach((line) => {
    const row: QuoteFormErrors['lines'][string] = {};
    if (!isNumber(line.unitPrice) || line.unitPrice <= 0) row.unitPrice = 'priceRequired';
    if (isNumber(line.finalPrice) && line.finalPrice < 0) row.finalPrice = 'negative';
    const specification = line.specification.trim();
    if (specification.length > QUOTE_LIMITS.specification) row.specification = 'tooLong';
    if (Object.keys(row).length > 0) lines[line.requestItemId] = row;
  });

  if (options.filesMissing) fields.id = 'filesRequired';
  return { fields, lines };
};

export const hasQuoteErrors = (errors: QuoteFormErrors): boolean =>
  Object.keys(errors.fields).length > 0 || Object.keys(errors.lines).length > 0;

const toOverrides = (
  values: QuoteFormValues,
  term: PaymentTermOption | undefined
): TermOverridesInput => {
  const fields = termFields(term);
  const overrides: TermOverridesInput = {};
  if (fields.advance && isNumber(values.advancePercent)) {
    overrides.advancePercent = values.advancePercent;
  }
  if (fields.installments && isNumber(values.installments)) {
    overrides.installments = values.installments;
    if (values.installmentPercents.length > 0) {
      overrides.installmentPercents = values.installmentPercents as number[];
    }
  }
  if (fields.periods && isNumber(values.periods)) overrides.periods = values.periods;
  if (fields.periods && values.periodUnit) overrides.periodUnit = values.periodUnit;
  if (fields.due && isNumber(values.dueDays)) overrides.dueDays = values.dueDays;
  if (fields.retention) {
    if (isNumber(values.retentionPercent)) overrides.retentionPercent = values.retentionPercent;
    if (isNumber(values.maintenanceDuration)) {
      overrides.maintenanceDuration = values.maintenanceDuration;
      overrides.maintenanceUnit = values.maintenanceUnit;
    }
  }
  return overrides;
};

const optionalScores = (scores: QuoteScores): QuoteInput['scores'] => {
  const entries = SCORE_KEYS.flatMap((key) => {
    const value = scores[key];
    return value === null ? [] : [[key, value] as const];
  });
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

/** The quote as the service takes it. */
export const toQuoteInput = (
  values: QuoteFormValues,
  term: PaymentTermOption | undefined,
  options: { allowFinalPrice?: boolean } = {}
): QuoteInput => ({
  ...(values.id ? { id: values.id } : {}),
  vendor: values.vendorId,
  quotationNumber: values.number.trim(),
  validUntil: values.validUntil || null,
  description: values.description.trim(),
  paymentTerm: values.paymentTermId,
  termOverrides: toOverrides(values, term),
  leadDays: Number(values.leadDays),
  warranty: composeWarranty(values),
  withReceipt: values.withReceipt,
  isPriceIncludeTax: values.isPriceIncludeTax,
  discountType: values.discountType,
  discountValue: isNumber(values.discountValue) ? values.discountValue : 0,
  shippingAmount: isNumber(values.shippingAmount) ? values.shippingAmount : 0,
  lines: values.lines.map((line) => ({
    requestItem: line.requestItemId,
    unitPrice: Number(line.unitPrice),
    finalPrice:
      options.allowFinalPrice !== false && isNumber(line.finalPrice) ? line.finalPrice : null,
    specification: line.specification.trim(),
    ...((line.taxIds ?? (line.taxId ? [line.taxId] : [])).length > 0 && {
      taxes: line.taxIds ?? [line.taxId],
    }),
  })),
  scores: optionalScores(values.scores),
});

/** The custom percents with exactly `count` slots: typed values stay, new slots are empty. */
export const resizePercents = (percents: (number | '')[], count: number): (number | '')[] =>
  Array.from({ length: count }, (_, index) => percents[index] ?? '');

/** What the typed percents add up to, to two decimals; an empty slot counts as 0. */
export const percentTotal = (percents: (number | '')[]): number =>
  Math.round(
    percents.reduce<number>((total, value) => total + (value === '' ? 0 : value), 0) * 100
  ) / 100;
