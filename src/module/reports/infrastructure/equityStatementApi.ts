import apiClient from '@/lib/http/apiClient';
import type { EquityParams, EquityStatement, EquityView } from '../domain/equityStatement';
import { filenameFromHeader } from './reportRequest';

const endpoint = '/v1/reports/equity-change';
export async function getEquityStatement(params: EquityParams, signal: AbortSignal) {
  const response = await apiClient.get<{ data: EquityStatement }>(endpoint, { params, signal });
  return response.data.data;
}
export async function exportEquityStatement(
  params: EquityParams,
  view: EquityView,
  type: 'pdf' | 'csv' | 'xlsx',
  signal: AbortSignal
) {
  const response = await apiClient.get<Blob>(`${endpoint}/export/${type}`, {
    params: { ...params, view },
    responseType: 'blob',
    signal,
  });
  return {
    blob: response.data,
    filename: filenameFromHeader(
      response.headers['content-disposition'],
      `equity-${params.endDate}.${type}`
    ),
  };
}
