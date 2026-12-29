import api from '@/lib/http/apiClient';
import type { MasterImportPreview, MasterImportResult } from '@/lib/http/masterImport';

const url = '/v1/stock/openings';
export interface OpeningLine {
  product: string;
  quantity: number | string;
  unitCost: number | string;
}
export interface OpeningDocument {
  id: string;
  number: string;
  date: string;
  warehouse: string;
  status: 'pending' | 'posted' | 'rejected' | 'void';
  precision: number;
  total: number;
  waitingFor?: string[];
  createdByName?: string;
  createdAt: string;
  approvedByName?: string;
  approvedAt?: string;
  closedByName?: string;
  reason?: string;
  note?: string;
  lines: (OpeningLine & { name: string; sku?: string; unit?: string; value: number })[];
  warning: boolean;
}
type Option = { value: string; label: string; warning?: boolean };
type Result<T> = { data: T };
export const listOpenings = async () => (await api.get<Result<OpeningDocument[]>>(url)).data.data;
export const openingOptions = async () =>
  (await api.get<Result<{ warehouses: Option[]; products: Option[] }>>(`${url}/options`)).data.data;
export const submitOpening = (date: string, warehouse: string, lines: OpeningLine[], note = '') =>
  api.post<Result<{ documentIds: string[] }>>(url, {
    date,
    warehouse,
    note,
    lines: lines.map((l) => ({ ...l, quantity: Number(l.quantity), unitCost: Number(l.unitCost) })),
  });
export const decideOpening = (
  id: string,
  action: 'approve' | 'reject' | 'withdraw' | 'cancel',
  reason: string
) => api.patch([url, id, action].join('/'), { reason });
export const downloadOpening = async () => {
  const res = await api.get<Blob>(`${url}/import/template`, { responseType: 'blob' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(res.data);
  link.download = 'template-impor-stok-awal.xlsx';
  link.click();
  URL.revokeObjectURL(link.href);
};
async function upload<T>(file: File, token?: string) {
  const form = new FormData();
  form.append('file', file);
  if (token) form.append('previewToken', token);
  return (await api.post<Result<T>>(url + (token ? '/commit/import' : '/import'), form)).data.data;
}
export const previewOpening = (file: File) => upload<MasterImportPreview>(file);
export const commitOpening = (file: File, token: string) =>
  upload<MasterImportResult & { documentIds: string[] }>(file, token);
