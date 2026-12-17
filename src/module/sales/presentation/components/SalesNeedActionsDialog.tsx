import {
  NeedActionsDialog,
  type NeedActionCategory,
  type NeedActionItem,
} from '@/components/NeedActionsDialog/NeedActionsDialog';
import { loadAllPages } from '@/components/NeedActionsDialog/loadAllPages';
import { useApprovalBadgeCounts } from '@/module/approval-badges';
import { t } from '@/i18n';
import { fetchSales } from '@/module/sales/infrastructure/saleApi';
import { fetchQuotes } from '@/module/sales/infrastructure/saleQuoteApi';
import { fetchOrders } from '@/module/sales/infrastructure/saleOrderApi';
import { fetchReturns } from '@/module/sales/infrastructure/saleReturnApi';
import { routes } from '@/router/routes';

type Kind = 'invoices' | 'quotes' | 'orders' | 'returns' | 'all';
type Severity = NonNullable<NeedActionItem['severity']>;

const detail = (path: string, id: string) => path.replace(':id', id);

const dayNumber = (value: string | null | undefined): number | null => {
  if (!value) return null;
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return null;
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return Math.floor(timestamp / 86_400_000);
};

const todayDayNumber = (): number => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: 'year' | 'month' | 'day') =>
    parts.find((item) => item.type === type)?.value ?? '';
  return dayNumber(`${part('year')}-${part('month')}-${part('day')}`) ?? 0;
};

const severityForActionDate = (
  date: string | null | undefined,
  dateKind: NonNullable<NeedActionItem['dateKind']>,
  overdueWithoutDate = false
): Severity => {
  const actionDay = dayNumber(date);
  if (actionDay === null) return overdueWithoutDate ? 'stale' : 'ok';

  const daysUntil = actionDay - todayDayNumber();
  if (dateKind === 'due' || dateKind === 'target') {
    if (daysUntil < -7) return 'stale';
    if (daysUntil < 0) return 'warn';
    return 'ok';
  }

  const waitingDays = -daysUntil;
  if (waitingDays > 7) return 'stale';
  if (waitingDays > 0) return 'warn';
  return 'ok';
};

const categoryForActionDate = (
  date: string | null | undefined,
  dateKind: NonNullable<NeedActionItem['dateKind']>
): NeedActionCategory => {
  const actionDay = dayNumber(date);
  if (actionDay === null) return 'new';

  const daysUntil = actionDay - todayDayNumber();
  if ((dateKind === 'due' || dateKind === 'target') && daysUntil < 0) return 'overdue';
  if (dateKind !== 'due' && dateKind !== 'target' && daysUntil < -7) return 'longRunning';
  return 'new';
};

async function loadSalesActions(kind: Kind): Promise<NeedActionItem[]> {
  if (kind === 'all') {
    const groups = await Promise.all(
      (['invoices', 'quotes', 'orders', 'returns'] as const).map(loadSalesActions)
    );
    return groups.flat();
  }
  if (kind === 'invoices') {
    const invoices = await loadAllPages((page) =>
      fetchSales({
        page,
        limit: 100,
        paymentStatus: ['UNPAID', 'OVERDUE'],
      })
    );
    return invoices.map((invoice) => ({
      id: invoice.id,
      title: t(
        invoice.displayStatus.code === 'OVERDUE' ? 'invoiceOverdue' : 'invoiceOpen',
        undefined,
        'needActions'
      ),
      number: invoice.transactionNumber,
      detail: invoice.customer?.displayName,
      date: invoice.dueDate,
      dateKind: 'due',
      category: categoryForActionDate(invoice.dueDate, 'due'),
      severity: severityForActionDate(
        invoice.dueDate,
        'due',
        invoice.displayStatus.code === 'OVERDUE'
      ),
      path: detail(routes.sales.detail, invoice.id),
      action: t('reviewInvoice', undefined, 'needActions'),
    }));
  }
  if (kind === 'quotes') {
    const quotes = await loadAllPages((page) => fetchQuotes({ page, limit: 100, tab: 'accepted' }));
    return quotes
      .filter((quote) => !quote.order)
      .map((quote) => ({
        id: quote.id,
        title: t('quote', undefined, 'needActions'),
        number: quote.transactionNumber,
        detail: quote.customer?.displayName,
        date: quote.acceptedAt,
        dateKind: 'accepted',
        category: categoryForActionDate(quote.acceptedAt, 'accepted'),
        severity: severityForActionDate(quote.acceptedAt, 'accepted'),
        path: detail(routes.sales.quotationDetail, quote.id),
        action: t('createOrder', undefined, 'needActions'),
      }));
  }
  if (kind === 'orders') {
    const orders = await loadAllPages((page) => fetchOrders({ page, limit: 100 }));
    return orders
      .filter((order) => order.status === 'CONFIRMED' || order.status === 'PARTIALLY_INVOICED')
      .map((order) => ({
        id: order.id,
        title: t('order', undefined, 'needActions'),
        number: order.transactionNumber,
        detail: order.customer?.displayName,
        date: order.targetDate,
        dateKind: 'target',
        category: categoryForActionDate(order.targetDate, 'target'),
        severity: severityForActionDate(order.targetDate, 'target'),
        path: detail(routes.sales.orderDetail, order.id),
        action: t('createInvoice', undefined, 'needActions'),
      }));
  }
  const returns = await loadAllPages((page) => fetchReturns({ page, limit: 100 }));
  return returns
    .filter((item) => item.status === 'DRAFT' || item.creditRemaining > 0)
    .map((item) => ({
      id: item.id,
      title: t(item.status === 'DRAFT' ? 'returnDraft' : 'returnCredit', undefined, 'needActions'),
      number: item.transactionNumber,
      detail: item.customer?.displayName,
      date: item.transactionDate,
      dateKind: 'transaction',
      category: categoryForActionDate(item.transactionDate, 'transaction'),
      severity: severityForActionDate(item.transactionDate, 'transaction'),
      path: detail(routes.sales.returnDetail, item.id),
      action: t(item.status === 'DRAFT' ? 'issueReturn' : 'settleCredit', undefined, 'needActions'),
    }));
}

export function SalesNeedActionsDialog({ kind }: Readonly<{ kind: Kind }>) {
  const badgeQuery = useApprovalBadgeCounts();
  const sales = badgeQuery.data?.sales;
  const count =
    kind === 'all'
      ? (sales?.invoices ?? 0) + (sales?.quotes ?? 0) + (sales?.orders ?? 0) + (sales?.returns ?? 0)
      : (sales?.[kind] ?? 0);
  return (
    <NeedActionsDialog
      count={count}
      queryKey={['sales', kind]}
      load={() => loadSalesActions(kind)}
      refreshCount={() => badgeQuery.refetch()}
      showFilters
    />
  );
}
