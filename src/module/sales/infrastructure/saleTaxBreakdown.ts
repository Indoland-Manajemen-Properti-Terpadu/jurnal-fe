import type { SaleTaxBreakdown } from '../domain/saleTaxBreakdown';
import { toMoney, toNumber, toRefId } from './saleMapperUtils';

export type SaleTaxBreakdownDto = {
  tax?: string | { id?: string; _id?: string };
  name?: string;
  rate?: unknown;
  effect?: string;
  amount?: unknown;
};

export const mapSaleTaxBreakdown = (rows: SaleTaxBreakdownDto[] | undefined): SaleTaxBreakdown[] =>
  (rows ?? []).map((row) => ({
    tax: toRefId(row.tax) || '',
    name: row.name || '',
    rate: toNumber(row.rate),
    effect: row.effect === 'deduct' ? 'deduct' : 'add',
    amount: toMoney(row.amount),
  }));
