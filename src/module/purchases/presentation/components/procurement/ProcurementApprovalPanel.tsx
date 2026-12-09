import { useTranslation } from '@/i18n';
import type { ApprovalState } from '@/module/purchases/domain/purchaseCommon';
import type { ProcurementRejectKind } from '@/module/purchases/domain/procurement';
import { ApprovalPanel } from '@/module/purchases/presentation/components/shared/ApprovalPanel';

interface ProcurementApprovalPanelProps {
  approval: ApprovalState;
  status: string;
  canApprove: boolean;
  busy: boolean;
  onApprove: (note?: string) => void;
  onReject: (reason: string, kind: ProcurementRejectKind) => void;
}

/** The procurement-specific rejection choices and the shared approval trail. */
export const ProcurementApprovalPanel = ({
  approval,
  status,
  canApprove,
  busy,
  onApprove,
  onReject,
}: Readonly<ProcurementApprovalPanelProps>) => {
  const { t } = useTranslation('purchases');

  return (
    <ApprovalPanel
      bare
      actionsOnly
      approval={approval}
      status={status}
      waitingStatus="SUBMITTED"
      canApprove={canApprove}
      busy={busy}
      rejectOptions={[
        {
          value: 'REVISION',
          label: t('procurement.reject.revision'),
          description: t('procurement.reject.revisionDescription'),
          confirmLabel: t('procurement.reject.revisionConfirm'),
        },
        {
          value: 'VENDOR',
          label: t('procurement.reject.vendor'),
          description: t('procurement.reject.vendorDescription'),
          confirmLabel: t('procurement.reject.vendorConfirm'),
        },
      ]}
      hideRejectionAlert
      onApprove={onApprove}
      onReject={(reason, kind) => onReject(reason, kind === 'VENDOR' ? 'VENDOR' : 'REVISION')}
    />
  );
};
