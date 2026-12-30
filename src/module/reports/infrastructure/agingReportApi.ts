import apiClient from '@/lib/http/apiClient';
import type { AgingFilters, AgingReport } from '../domain/agingReport.types';
import {
  ReportRequestError,
  blobErrorMessage,
  filenameFromHeader,
  reportErrorMessage,
  statusOf,
} from './reportRequest';

type AgingReportResponse = Omit<AgingReport, 'warnings'> & {
  warnings?: Array<string | { code: string; invoiceId?: string; message: string }>;
};

const endpoint = (kind: AgingFilters['kind']) => `/v1/reports/${kind}-aging`;
const params = ({ asOf, groupBy, search, detail }: AgingFilters) => ({
  asOf,
  groupBy,
  ...(search?.trim() ? { search: search.trim() } : {}),
  ...(detail ? { detail } : {}),
});

export const agingReportApi = {
  async getReport(filters: AgingFilters, signal?: AbortSignal): Promise<AgingReport> {
    try {
      const response = await apiClient.get<{ data: AgingReportResponse }>(endpoint(filters.kind), {
        params: params(filters),
        signal,
      });
      return {
        ...response.data.data,
        warnings: (response.data.data.warnings ?? []).map((warning) =>
          typeof warning === 'string' ? warning : warning.message
        ),
      };
    } catch (error) {
      throw new ReportRequestError(
        reportErrorMessage(error, 'Laporan umur gagal dimuat.'),
        statusOf(error)
      );
    }
  },

  async getFile(filters: AgingFilters, type: 'pdf' | 'xlsx' | 'csv' | 'print') {
    const path = type === 'print' ? '/print' : `/export/${type}`;
    try {
      const response = await apiClient.get<Blob>(`${endpoint(filters.kind)}${path}`, {
        params: { asOf: filters.asOf },
        responseType: 'blob',
      });
      const extension = type === 'print' ? 'pdf' : type;
      return {
        blob: response.data,
        filename: filenameFromHeader(
          response.headers['content-disposition'],
          `${filters.kind}-aging-${filters.asOf}.${extension}`
        ),
      };
    } catch (error) {
      throw new ReportRequestError(
        await blobErrorMessage(error, 'Berkas laporan gagal dimuat.'),
        statusOf(error)
      );
    }
  },
};
