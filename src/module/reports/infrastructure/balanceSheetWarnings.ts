import type { BalanceSheetWarning } from '@/module/reports/domain/balanceSheet.types';
import { asArray, asRecord, safeNumber, safeString } from './reportValue';

export function mapWarnings(data: Record<string, unknown>, endDate: string): BalanceSheetWarning[] {
  const explicit = asArray(data.warnings);
  const raw = explicit.length
    ? explicit
    : [
        ...asArray(data.unmapped).map((item) => ({ ...asRecord(item), status: 'Periksa akun' })),
        ...asArray(data.cashWarnings).map((item) => ({
          ...asRecord(item),
          status: 'Saldo kas negatif',
        })),
      ];
  return raw.map((item) => {
    const source = asRecord(item);
    const number = source.code ?? source.accountNumber ?? source.number;
    return {
      accountNumber: number ? safeString(number) : null,
      accountName: safeString(source.accountName ?? source.name, 'Akun Tanpa Nama'),
      balance: safeNumber(source.balance ?? source.totalAmount),
      date: safeString(source.date, endDate),
      period: source.period === 'comparison' ? 'comparison' : 'current',
      status: safeString(source.status),
    };
  });
}
