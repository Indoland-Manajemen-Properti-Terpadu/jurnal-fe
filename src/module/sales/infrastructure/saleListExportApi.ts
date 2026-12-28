import apiClient from '@/lib/http/apiClient';

export type SaleListExportKind =
  | 'invoices'
  | 'quotes'
  | 'orders'
  | 'payments'
  | 'returns'
  | 'receivableCustomers'
  | 'receivableInvoices';
export type SaleListExportFormat = 'pdf' | 'xlsx' | 'csv';
export type SaleListExportParams = Record<string, string | number | boolean | undefined>;

const endpoints: Record<SaleListExportKind, string> = {
  invoices: '/v1/sales',
  quotes: '/v1/sale-quotes',
  orders: '/v1/sale-orders',
  payments: '/v1/sale-payments',
  returns: '/v1/sale-returns',
  receivableCustomers: '/v1/sales/receivables/workbench',
  receivableInvoices: '/v1/sales/receivables/workbench',
};

export const fetchSaleListExport = async (
  kind: SaleListExportKind,
  format: SaleListExportFormat,
  params: SaleListExportParams
): Promise<Blob> => {
  const { data } = await apiClient.get<Blob>(`${endpoints[kind]}/export/${format}`, {
    params,
    responseType: 'blob',
  });
  return data;
};
