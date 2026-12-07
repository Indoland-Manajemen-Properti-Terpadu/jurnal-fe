import type { ListParams } from '@/module/purchases/infrastructure/purchaseApi';

export type DocumentKind =
  | 'requests'
  | 'orders'
  | 'receipts'
  | 'bills'
  | 'paymentRequests'
  | 'payments'
  | 'returns';

/**
 * Every key starts with the signed-in user, so the cache of one user is never served to the next
 * user who signs in within the same session.
 */
export const purchaseKeys = {
  all: (scope: string) => ['purchases', scope] as const,
  access: (scope: string) => [...purchaseKeys.all(scope), 'access'] as const,
  lookups: (scope: string) => [...purchaseKeys.all(scope), 'lookups'] as const,
  suppliers: (scope: string, search: string) =>
    [...purchaseKeys.lookups(scope), 'suppliers', search] as const,
  paymentRequestVendors: (scope: string, source: 'REGULAR' | 'ADVANCE') =>
    [...purchaseKeys.lookups(scope), 'payment-request-vendors', source] as const,
  paymentRequestFunding: (scope: string, amount: number) =>
    [...purchaseKeys.lookups(scope), 'payment-request-funding', amount] as const,
  products: (scope: string, search: string) =>
    [...purchaseKeys.lookups(scope), 'products', search] as const,
  documents: (scope: string, kind: DocumentKind) => [...purchaseKeys.all(scope), kind] as const,
  list: (scope: string, kind: DocumentKind, params: ListParams) =>
    [...purchaseKeys.documents(scope, kind), 'list', params] as const,
  detail: (scope: string, kind: DocumentKind, id: string) =>
    [...purchaseKeys.documents(scope, kind), 'detail', id] as const,
  priceChanges: (scope: string, params: Record<string, unknown>) =>
    [...purchaseKeys.all(scope), 'price-changes', params] as const,
  credits: (scope: string, vendor: string) =>
    [...purchaseKeys.all(scope), 'credits', vendor] as const,
  dashboard: (scope: string, part: 'summary' | 'actions' | 'config') =>
    [...purchaseKeys.all(scope), 'dashboard', part] as const,
  retention: (scope: string, part: 'report' | 'tasks') =>
    [...purchaseKeys.all(scope), 'retention', part] as const,
  chain: (scope: string, type: string, id: string) =>
    [...purchaseKeys.all(scope), 'chain', type, id] as const,
  aging: (scope: string, params: { asOf?: string; vendor?: string }) =>
    [...purchaseKeys.all(scope), 'aging', params] as const,
};
