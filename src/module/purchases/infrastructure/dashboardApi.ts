import type {
  ActionTargetType,
  DashboardActions,
  DashboardConfig,
  DashboardSummary,
} from '@/module/purchases/domain/dashboard';
import type {
  ChainDocumentCollection,
  ChainDocument,
  ChainFlowStage,
  ChainType,
  DocumentChain,
} from '@/module/purchases/domain/documentChain';
import type { ApiEnvelope } from '@/module/purchases/infrastructure/purchaseDto';
import { http } from '@/module/purchases/infrastructure/purchaseHttp';
import type { ListParams } from '@/module/purchases/infrastructure/purchaseApi';
import {
  toRetentionSummary,
  type SummaryRetentionDto,
} from '@/module/purchases/infrastructure/retentionApi';

const DASHBOARD = '/v1/purchase-dashboard';

interface SummaryDto extends Omit<DashboardSummary, 'payables' | 'retention'> {
  payables?: DashboardSummary['payables'];
  retention?: SummaryRetentionDto;
}

interface ActionsDto {
  total: number;
  late: number;
  bySeverity?: DashboardActions['bySeverity'];
  oldest?: ActionsDtoItem | null;
  items: ActionsDtoItem[];
}

interface ActionsDtoItem {
  key: string;
  title: string;
  subtitle?: string | null;
  cta?: string | null;
  target: DashboardActions['items'][number]['target'];
  waiting?: number | null;
  late?: number | null;
  due?: string | null;
  severity?: DashboardActions['items'][number]['severity'];
}

const toAction = (item: ActionsDtoItem): DashboardActions['items'][number] => ({
  key: item.key,
  title: item.title,
  subtitle: item.subtitle ?? '',
  cta: item.cta ?? '',
  target: item.target,
  waiting: item.waiting ?? null,
  late: item.late ?? null,
  due: item.due ?? null,
  severity: item.severity,
});

/** Counts per stage, procurement routes, what is ready to pay and, with the report right, payables. */
export const getDashboardSummary = async (
  params: ListParams = { period: 'all' }
): Promise<DashboardSummary> => {
  const { data } = await http.get<ApiEnvelope<SummaryDto>>(`${DASHBOARD}/summary`, params);
  return {
    ...data,
    payables: data.payables ?? null,
    retention: toRetentionSummary(data.retention),
  };
};

/** "Perlu tindakan": what this user can act on now, most overdue first (the server sorts it). */
export const getDashboardActions = async (
  targetType?: ActionTargetType,
  params: ListParams = { period: 'all' }
): Promise<DashboardActions> => {
  const { data } = await http.get<ApiEnvelope<ActionsDto>>(`${DASHBOARD}/actions`, {
    ...params,
    ...(targetType ? { targetType } : {}),
  });
  return {
    total: data.total,
    late: data.late,
    bySeverity: data.bySeverity,
    oldest: data.oldest ? toAction(data.oldest) : null,
    items: data.items.map(toAction),
  };
};

export const getDashboardConfig = async (): Promise<DashboardConfig> =>
  (await http.get<ApiEnvelope<DashboardConfig>>(`${DASHBOARD}/config`)).data;

interface ChainDocumentDto {
  id: string;
  transactionNumber?: string | null;
  status?: string | null;
  statusLabel?: string | null;
  kind?: string | null;
  procurement?: {
    route?: string | null;
    routeLabel?: string | null;
    status?: string | null;
    statusLabel?: string | null;
  } | null;
  reorderSource?: { id: string; transactionNumber?: string | null } | null;
  reorderApproval?: { statusLabel?: string | null; stage?: number | null } | null;
}

type ChainCollectionDto = Partial<Record<ChainDocumentCollection, ChainDocumentDto[] | null>>;

interface ChainFlowStageDto extends ChainCollectionDto {
  type: string;
  label?: string | null;
  purchaseOrderId?: string | null;
  note?: string | null;
  completed?: boolean | null;
  status?: string | null;
  statusLabel?: string | null;
}

type ChainDto = ChainCollectionDto & { flow?: ChainFlowStageDto[] | null };

const toChainDocs = (docs: ChainDocumentDto[] | null | undefined): ChainDocument[] =>
  (docs ?? []).map((doc) => ({
    id: doc.id,
    number: doc.transactionNumber ?? '',
    status: doc.status ?? '',
    statusLabel: doc.statusLabel ?? undefined,
    kind: doc.kind ?? undefined,
    procurement: doc.procurement
      ? {
          route: doc.procurement.route ?? undefined,
          routeLabel: doc.procurement.routeLabel ?? '',
          status: doc.procurement.status ?? undefined,
          statusLabel: doc.procurement.statusLabel ?? '',
        }
      : undefined,
    reorderSource: doc.reorderSource
      ? { id: doc.reorderSource.id, number: doc.reorderSource.transactionNumber ?? '' }
      : undefined,
    reorderApproval: doc.reorderApproval
      ? {
          statusLabel: doc.reorderApproval.statusLabel ?? undefined,
          stage: doc.reorderApproval.stage ?? undefined,
        }
      : undefined,
  }));

const toChainFlow = (
  stages: ChainFlowStageDto[] | null | undefined
): ChainFlowStage[] | undefined =>
  stages?.map((stage) => ({
    type: stage.type,
    label: stage.label ?? '',
    purchaseOrderId: stage.purchaseOrderId ?? undefined,
    note: stage.note ?? undefined,
    completed: stage.completed ?? undefined,
    status: stage.status ?? undefined,
    statusLabel: stage.statusLabel ?? undefined,
    purchaseRequests: toChainDocs(stage.purchaseRequests ?? undefined),
    purchaseOrders: toChainDocs(stage.purchaseOrders ?? undefined),
    goodsReceipts: toChainDocs(stage.goodsReceipts ?? undefined),
    purchaseBills: toChainDocs(stage.purchaseBills ?? undefined),
    paymentRequests: toChainDocs(stage.paymentRequests ?? undefined),
    purchasePayments: toChainDocs(stage.purchasePayments ?? undefined),
    purchaseReturns: toChainDocs(stage.purchaseReturns ?? undefined),
  }));

/** Every document linked to one document: the request it came from down to payments and returns. */
export const getDocumentChain = async (type: ChainType, id: string): Promise<DocumentChain> => {
  const { data } = await http.get<ApiEnvelope<ChainDto>>(`${DASHBOARD}/chain`, { type, id });
  return {
    purchaseRequests: toChainDocs(data.purchaseRequests),
    purchaseOrders: toChainDocs(data.purchaseOrders),
    goodsReceipts: toChainDocs(data.goodsReceipts),
    purchaseBills: toChainDocs(data.purchaseBills),
    paymentRequests: toChainDocs(data.paymentRequests),
    purchasePayments: toChainDocs(data.purchasePayments),
    purchaseReturns: toChainDocs(data.purchaseReturns),
    flow: toChainFlow(data.flow),
  };
};
