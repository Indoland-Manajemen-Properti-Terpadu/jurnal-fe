import {
  NeedActionsDialog,
  type NeedActionItem,
} from '@/components/NeedActionsDialog/NeedActionsDialog';
import { useApprovalBadgeCounts } from '@/module/approval-badges';
import { t } from '@/i18n';
import { canAccess, type PettyCashMenu } from '@/module/petty-cash/domain/pettyCashAccess';
import { getAccessProfile, listVouchers } from '@/module/petty-cash/infrastructure/pettyCashApi';
import { listCounts } from '@/module/petty-cash/infrastructure/pettyCashCountApi';
import { listReimbursements } from '@/module/petty-cash/infrastructure/pettyCashReplenishmentApi';
import { listAdvances } from '@/module/petty-cash/infrastructure/pettyCashAdvanceApi';
import { routes } from '@/router/routes';

async function allPages<T>(
  fetchPage: (page: number) => Promise<{ items: T[]; totalPages: number }>
) {
  const first = await fetchPage(1);
  const items = [...first.items];
  for (let page = 2; page <= first.totalPages; page += 1) {
    items.push(...(await fetchPage(page)).items);
  }
  return items;
}

const actionPath = (fundId: string, tab: string, type: string, id: string) =>
  `${routes.pettyCash.main}?${new URLSearchParams({ fund: fundId, tab, actionType: type, action: id })}`;

async function loadActions(): Promise<NeedActionItem[]> {
  const profile = await getAccessProfile();
  const canRead = (...menus: PettyCashMenu[]) =>
    menus.some((menu) => canAccess(profile, menu, 'read'));
  const [vouchers, counts, reimbursements, advances] = await Promise.all([
    canRead('JP-PC-FUND', 'JP-PC-VCH', 'JP-PC-APR-VCH', 'JP-PC-VFV', 'JP-PC-RMB', 'JP-PC-DSB')
      ? allPages((page) => listVouchers({ page, limit: 100, status: ['PENDING_APPROVAL'] }))
      : [],
    canRead('JP-PC-FUND', 'JP-PC-CNT', 'JP-PC-APR-CNT')
      ? allPages((page) => listCounts({ page, limit: 100, status: ['SUBMITTED'] }))
      : [],
    canRead('JP-PC-FUND', 'JP-PC-RMB', 'JP-PC-DSB', 'JP-PC-APR-RMB')
      ? allPages((page) => listReimbursements({ page, limit: 100, status: ['SUBMITTED'] }))
      : [],
    canRead('JP-PC-FUND', 'JP-PC-ADV', 'JP-PC-APR-ADV', 'JP-PC-APR-AVF', 'JP-PC-CST', 'JP-PC-CTL')
      ? allPages((page) => listAdvances({ page, limit: 100, status: ['PENDING_APPROVAL'] }))
      : [],
  ]);
  return [
    ...vouchers
      .filter((item) => item.canDecide)
      .map((item) => ({
        id: `voucher:${item.id}`,
        title: t('voucher', undefined, 'needActions'),
        number: item.voucherNumber,
        detail: item.fund.name,
        date: item.submittedAt,
        path: actionPath(item.fund.id, 'vouchers', 'voucher', item.id),
        action: t('reviewVoucher', undefined, 'needActions'),
      })),
    ...counts
      .filter((item) => item.canDecide)
      .map((item) => ({
        id: `count:${item.id}`,
        title: t('count', undefined, 'needActions'),
        number: item.countNumber,
        detail: item.fund.name,
        date: item.submittedAt,
        path: actionPath(item.fund.id, 'counts', 'count', item.id),
        action: t('reviewCount', undefined, 'needActions'),
      })),
    ...reimbursements
      .filter((item) => item.canDecide)
      .map((item) => ({
        id: `reimbursement:${item.id}`,
        title: t('reimbursement', undefined, 'needActions'),
        number: item.reimbursementNumber,
        detail: item.fund.name,
        date: item.submittedAt,
        path: actionPath(item.fund.id, 'replenishments', 'replenishment', item.id),
        action: t('reviewReimbursement', undefined, 'needActions'),
      })),
    ...advances
      .filter((item) => item.canDecide)
      .map((item) => ({
        id: `advance:${item.id}`,
        title: t('advance', undefined, 'needActions'),
        number: item.advanceNumber,
        detail: item.fund.name,
        date: item.createdAt,
        path: actionPath(item.fund.id, 'advances', 'advance', item.id),
        action: t('reviewAdvance', undefined, 'needActions'),
      })),
  ].sort((a, b) => new Date(a.date ?? 0).getTime() - new Date(b.date ?? 0).getTime());
}

export function PettyCashNeedActionsDialog() {
  const count = useApprovalBadgeCounts().data?.pettyCash ?? 0;
  return <NeedActionsDialog count={count} queryKey={['petty-cash']} load={loadActions} />;
}
