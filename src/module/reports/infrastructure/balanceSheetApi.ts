import axios from 'axios';
import apiClient from '@/lib/http/apiClient';
import type {
  BalanceSheetData,
  BalanceSheetExportType,
  BalanceSheetQueryParams,
} from '@/module/reports/domain/balanceSheet.types';
import { mapBalanceSheetResponse } from './balanceSheetMapper';
import { isRequestCanceled } from './requestCancel';

function parseErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 403) return 'Akses ke laporan neraca ditolak.';
    if (error.response?.status === 404) return 'Laporan neraca tidak tersedia untuk periode ini.';
    if (!error.response) return 'Koneksi ke server terputus. Pastikan koneksi internet stabil.';
    const msg = (error.response?.data as { message?: string })?.message;
    if (msg) return msg;
  }
  return error instanceof Error
    ? error.message
    : 'Terjadi kesalahan saat memproses laporan neraca.';
}

export const balanceSheetApi = {
  async getReport(
    params: BalanceSheetQueryParams,
    signal?: AbortSignal
  ): Promise<BalanceSheetData> {
    try {
      const read = async (range: { startDate: string; endDate: string }) =>
        mapBalanceSheetResponse(
          (
            await apiClient.get<unknown>('/v1/reports/balance-sheet', {
              // Keep zero-balance accounts available for the local visibility switch.
              // Each snapshot is still calculated by the server at its own cut-off.
              params: { startDate: range.startDate, endDate: range.endDate, showZero: true },
              signal,
            })
          ).data,
          range
        );
      const [current, compare] = await Promise.all([
        read(params),
        params.comparePeriod ? read(params.comparePeriod) : Promise.resolve(null),
      ]);
      return {
        ...current,
        compare: compare ?? current.compare ?? null,
        compareAsOf: compare?.endDate ?? current.compareAsOf,
        warnings: [
          ...current.warnings,
          ...(compare?.warnings ?? []).map((warning) => ({
            ...warning,
            period: 'comparison' as const,
          })),
        ].filter(
          (warning, index, warnings) =>
            warnings.findIndex(
              (item) =>
                item.accountNumber === warning.accountNumber &&
                item.accountName === warning.accountName &&
                item.date === warning.date &&
                item.period === warning.period &&
                item.status === warning.status &&
                item.balance === warning.balance
            ) === index
        ),
      };
    } catch (error) {
      if (isRequestCanceled(error)) throw error;
      throw new Error(parseErrorMessage(error));
    }
  },

  async exportReport(
    params: BalanceSheetQueryParams,
    type: BalanceSheetExportType,
    signal?: AbortSignal,
    options: { summary?: boolean; showZero?: boolean } = {}
  ): Promise<Blob> {
    try {
      const response = await apiClient.get<Blob>(`/v1/reports/balance-sheet/export/${type}`, {
        params: {
          startDate: params.startDate,
          endDate: params.endDate,
          ...(params.comparePeriod
            ? {
                compare: 'custom',
                compareStartDate: params.comparePeriod.startDate,
                compareEndDate: params.comparePeriod.endDate,
              }
            : {}),
          summary: options.summary ?? false,
          showZero: options.showZero ?? false,
        },
        responseType: 'blob',
        signal,
      });
      return response.data;
    } catch (error) {
      if (isRequestCanceled(error)) throw error;
      throw new Error(parseErrorMessage(error));
    }
  },
};
