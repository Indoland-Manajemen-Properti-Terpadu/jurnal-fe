import { Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { Procurement, ProcurementRejectKind } from '@/module/purchases/domain/procurement';
import type { NotesValues } from '@/module/purchases/domain/procurementNotes';
import { ProcurementApprovalPanel } from '@/module/purchases/presentation/components/procurement/ProcurementApprovalPanel';
import {
  ProcurementRejectionStatus,
  ProcurementRevisionNoteField,
} from '@/module/purchases/presentation/components/procurement/ProcurementRejectionContext';
import { ProcurementSubmit } from '@/module/purchases/presentation/components/procurement/ProcurementSubmit';
import { ProcurementNotes } from '@/module/purchases/presentation/components/procurement/ProcurementNotes';
import { AttachmentsCard } from '@/module/purchases/presentation/components/shared/AttachmentsCard';

interface ProcurementFormBodyProps {
  procurement: Procurement;
  requestId: string;
  editable: boolean;
  canApprove: boolean;
  busy: boolean;
  savePending: boolean;
  approvalBusy: boolean;
  ready: boolean;
  localErrors: string[];
  revisionNote: string;
  onRevisionNoteChange: (value: string) => void;
  onSaveNotes: (values: NotesValues) => Promise<unknown> | void;
  onSubmit: () => void;
  onApprove: (note?: string) => void;
  onReject: (reason: string, kind: ProcurementRejectKind) => void;
}

/** The reasons, attachments, submission action and approval trail beneath procurement quotes. */
export const ProcurementFormBody = ({
  procurement,
  requestId,
  editable,
  canApprove,
  busy,
  savePending,
  approvalBusy,
  ready,
  localErrors,
  revisionNote,
  onRevisionNoteChange,
  onSaveNotes,
  onSubmit,
  onApprove,
  onReject,
}: Readonly<ProcurementFormBodyProps>) => {
  const { t } = useTranslation('purchases');

  return (
    <Stack gap="md">
      <ProcurementRejectionStatus procurement={procurement} revisionNote={revisionNote} />
      <ProcurementNotes
        bare
        procurement={procurement}
        editable={editable}
        saving={savePending}
        onSave={onSaveNotes}
      />
      <AttachmentsCard
        bare
        target="request"
        documentId={requestId}
        attachments={procurement.negotiationAttachments}
        canUpload={editable}
        requestFile="negotiation"
        titleKey="procurement.notes.evidenceTitle"
      />
      {procurement.approvalPreview.length > 0 && editable && (
        <Text size="xs" c="dimmed">
          {t('procurement.approversPreview', {
            levels: procurement.approvalPreview
              .map((level) => `${level.name} (${level.roles.join(', ')})`)
              .join(' → '),
          })}
        </Text>
      )}
      {procurement.status === 'REJECTED' && editable && (
        <ProcurementRevisionNoteField value={revisionNote} onChange={onRevisionNoteChange} />
      )}
      {editable && (
        <ProcurementSubmit
          procurement={procurement}
          ready={ready}
          extraErrors={localErrors}
          loading={busy}
          onSubmit={onSubmit}
        />
      )}
      <ProcurementApprovalPanel
        approval={procurement.approval}
        status={procurement.status}
        canApprove={canApprove}
        busy={approvalBusy}
        onApprove={onApprove}
        onReject={onReject}
      />
    </Stack>
  );
};
