import apiClient from '@/lib/http/apiClient';
import type {
  AgingExportFormat,
  AgingFilters,
  AgingInvoice,
  AgingKind,
  AgingOverview,
  AgingReport,
  AgingRowsPage,
  AgingTableFilters,
} from '../domain/agingReport.types';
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
export const AGING_PAGE_SIZE = 50;
const params = ({ asOf, groupBy, search, detail }: Omit<AgingFilters, 'kind'>) => ({
  asOf,
  groupBy,
  ...(search?.trim() ? { search: search.trim() } : {}),
  ...(detail ? { detail } : {}),
});

const tableParams = ({ asOf, groupBy, search, bucket }: AgingTableFilters) => ({
  ...params({ asOf, groupBy, search }),
  ...(bucket ? { bucket } : {}),
});

const read = async <T>(url: string, query: object, signal?: AbortSignal): Promise<T> => {
  try {
    const response = await apiClient.get<{ data: T }>(url, { params: query, signal });
    return response.data.data;
  } catch (error) {
    throw new ReportRequestError(
      reportErrorMessage(error, 'Laporan umur gagal dimuat.'),
      statusOf(error)
    );
  }
};

const download = async (url: string, fallbackName: string, query?: object) => {
  try {
    const response = await apiClient.get<Blob>(url, { params: query, responseType: 'blob' });
    return {
      blob: response.data,
      filename: filenameFromHeader(response.headers['content-disposition'], fallbackName),
    };
  } catch (error) {
    throw new ReportRequestError(
      await blobErrorMessage(error, 'Berkas laporan gagal dimuat.'),
      statusOf(error)
    );
  }
};

export const agingReportApi = {
  getOverview: ({ kind, asOf }: Pick<AgingFilters, 'kind' | 'asOf'>, signal?: AbortSignal) =>
    read<AgingOverview>(`${endpoint(kind)}/overview`, { asOf }, signal),

  getRows: (filters: AgingTableFilters, page: number, signal?: AbortSignal) =>
    read<AgingRowsPage>(
      `${endpoint(filters.kind)}/rows`,
      { ...tableParams(filters), page, limit: AGING_PAGE_SIZE },
      signal
    ),

  /** The invoices behind one table row, under the same filters. */
  getInvoices: (filters: AgingTableFilters, groupId: string, signal?: AbortSignal) =>
    read<AgingInvoice[]>(
      `${endpoint(filters.kind)}/invoices`,
      { ...tableParams(filters), groupId },
      signal
    ),

  async getReport(filters: AgingFilters, signal?: AbortSignal): Promise<AgingReport> {
    const report = await read<AgingReportResponse>(endpoint(filters.kind), params(filters), signal);
    return {
      ...report,
      warnings: (report.warnings ?? []).map((warning) =>
        typeof warning === 'string' ? warning : warning.message
      ),
    };
  },

  /** The whole report of a date in one request. For a large report use `startExport`. */
  getFile({ kind, asOf }: Pick<AgingFilters, 'kind' | 'asOf'>, type: AgingExportFormat | 'print') {
    const path = type === 'print' ? '/print' : `/export/${type}`;
    const extension = type === 'print' ? 'pdf' : type;
    return download(`${endpoint(kind)}${path}`, `${kind}-aging-${asOf}.${extension}`, { asOf });
  },

  /** Makes the file on the server; a notification with a download link follows. */
  async startExport(
    { kind, asOf }: Pick<AgingFilters, 'kind' | 'asOf'>,
    format: AgingExportFormat
  ): Promise<void> {
    try {
      await apiClient.post(`${endpoint(kind)}/exports`, { asOf, format });
    } catch (error) {
      throw new ReportRequestError(
        reportErrorMessage(error, 'Berkas laporan gagal dimuat.'),
        statusOf(error)
      );
    }
  },

  /** The file of a finished `startExport`. */
  getExportFile: (kind: AgingKind, exportId: string) =>
    download(`${endpoint(kind)}/exports/${encodeURIComponent(exportId)}/file`, `${kind}-aging`),
};
