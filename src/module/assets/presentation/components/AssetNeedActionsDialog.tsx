import {
  NeedActionsDialog,
  type NeedActionCategory,
} from '@/components/NeedActionsDialog/NeedActionsDialog';
import { loadAllPages } from '@/components/NeedActionsDialog/loadAllPages';
import { useApprovalBadgeCounts } from '@/module/approval-badges';
import { t } from '@/i18n';
import { fetchMyGrants, mayDo } from '@/module/user-management';
import { fetchAssets } from '@/module/assets/infrastructure/assetApi';
import { fetchWriteOffs } from '@/module/assets/infrastructure/writeOffApi';
import { routes } from '@/router/routes';

const reportCategory = (submittedAt: string | null | undefined): NeedActionCategory => {
  if (!submittedAt) return 'new';
  const submitted = new Date(submittedAt).getTime();
  if (!Number.isFinite(submitted)) return 'new';
  return Date.now() - submitted > 7 * 24 * 60 * 60 * 1000 ? 'longRunning' : 'new';
};

export function AssetNeedActionsDialog() {
  const count = useApprovalBadgeCounts().data?.assetDecisions ?? 0;
  return (
    <NeedActionsDialog
      count={count}
      queryKey={['assets']}
      showFilters
      load={async () => {
        const grants = await fetchMyGrants();
        const canReadReports = ['JP-ASSET', 'JP-ASSET-WO', 'JP-ASSET-APR-WO'].some((menu) =>
          mayDo(grants, menu, 'read')
        );
        const canDecideReports = canReadReports && mayDo(grants, 'JP-ASSET-APR-WO', 'update');
        const canActivate =
          mayDo(grants, 'JP-ASSET', 'read') && mayDo(grants, 'JP-ASSET', 'update');
        const [reports, pendingAssets] = await Promise.all([
          canDecideReports
            ? loadAllPages((page) =>
                fetchWriteOffs({ page, limit: 100, status: 'PENDING_APPROVAL' })
              )
            : [],
          canActivate
            ? loadAllPages((page) => fetchAssets({ page, limit: 100, status: 'pending' }))
            : [],
        ]);
        return [
          ...reports
            .filter((report) => report.canDecide)
            .map((report) => ({
              id: report.id,
              title: t('asset', undefined, 'needActions'),
              number: report.number,
              detail: report.snapshot.name,
              date: report.submittedAt,
              category: reportCategory(report.submittedAt),
              path: routes.assets.writeOffDetail.replace(':id', report.id),
              action: t('reviewReport', undefined, 'needActions'),
            })),
          ...pendingAssets.map((asset) => ({
            id: asset.id,
            title: t('activateAsset', undefined, 'needActions'),
            number: asset.code,
            detail: asset.name,
            date: asset.acquisitionDate,
            path: routes.assets.detail.replace(':id', asset.id),
            action: t('reviewAsset', undefined, 'needActions'),
          })),
        ];
      }}
    />
  );
}
