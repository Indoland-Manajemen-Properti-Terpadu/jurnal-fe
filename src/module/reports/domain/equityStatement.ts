import type { NegativeNumberFormat } from '@/module/settings';

export type EquityView = 'summary' | 'matrix' | 'accounts';
export interface EquityRow {
  key?: string;
  label: string;
  kind?: 'normal' | 'info' | 'total' | 'grand' | 'review';
  code?: string;
  id?: string;
  values: number[];
}
export interface EquityPeriod {
  startDate: string;
  endDate: string;
  nonprofit: boolean;
  title: string;
  opening: { total: number };
  profit: number;
  closing: number;
  change: number;
  owner: number;
  hasOwner: boolean;
  unclassifiedCount: number;
  sources: {
    journalId: string | null;
    journalNumber?: number;
    date: string;
    code: string;
    account: string;
    memo: string;
    debit: number;
    credit: number;
    classification: string;
    classificationLabel: string;
  }[];
  hasReserve: boolean;
  reserve: number;
  tables: Record<
    EquityView,
    { headers: string[]; hints?: string[]; rows: EquityRow[] } | undefined
  >;
  checks: Record<'opening' | 'closing' | 'profit' | 'details', number>;
}
export interface EquityStatement extends EquityPeriod {
  precision: number;
  negativeFormat: NegativeNumberFormat;
  compare: EquityPeriod | null;
  breakdown?: 'month' | 'year';
  periods: EquityPeriod[];
}
export interface EquityParams {
  startDate: string;
  endDate: string;
  lang: string;
  breakdown?: 'month' | 'year';
  compareStartDate?: string;
  compareEndDate?: string;
}
