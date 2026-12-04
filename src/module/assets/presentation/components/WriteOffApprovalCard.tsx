import { useState } from 'react';
import { Alert, Button, Group, Stack, Text } from '@mantine/core';
import { IconCheck, IconShieldCheck, IconX } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { WriteOffReport } from '@/module/assets/domain/writeOff';
import { AssetCard } from '@/module/assets/presentation/components/AssetSection';
import { formatAssetDate } from '@/module/assets/presentation/components/formatAssetDate';
import { StepTimeline, type StepItem } from '@/module/assets/presentation/components/StepTimeline';
import { useCurrentUserId } from '@/module/assets/presentation/hooks/useWriteOffQueries';
import {
  WriteOffApproveModal,
  WriteOffRejectModal,
} from '@/module/assets/presentation/components/WriteOffDecisionModals';

/**
 * Who filed the report, who still has to sign it, and the decision when it is the user's — the
 * same card as the purchasing approvals.
 */
export function WriteOffApprovalCard({ report }: Readonly<{ report: WriteOffReport }>) {
  const { t } = useTranslation('assetWriteOffs');
  const me = useCurrentUserId().data;
  const [open, setOpen] = useState<'approve' | 'reject' | null>(null);
  const waiting = report.status === 'PENDING_APPROVAL';
  const decider = report.signatures[1];
  const roles = report.waitingOnRoles.join(', ') || t('roleApprover');
  const signatures = report.signatures.slice(1);
  const activeIndex = signatures.findIndex((signature) => signature.state === 'waiting');
  const approvalSteps: StepItem[] =
    report.status === 'REJECTED'
      ? [
          {
            id: 'rejected',
            state: 'refused',
            children: (
              <>
                <Text size="sm" fw={600} c="dark.8" lh={1.4}>
                  {t('stepRejected', { name: decider?.name ?? roles })}
                </Text>
                <Text size="xs" c="dimmed">
                  {formatAssetDate(report.decidedAt)}
                </Text>
              </>
            ),
          },
        ]
      : signatures.map((signature, index) => {
          const signed = signature.state === 'signed';
          const active = index === activeIndex;
          const role = signature.role || roles;
          return {
            id: `approval-${index}`,
            state: signed ? 'done' : active ? 'waiting' : 'upcoming',
            children: signed ? (
              <>
                <Text size="sm" fw={600} c="dark.8" lh={1.4}>
                  {t('stepApprovedForRole', { name: signature.name ?? '—', role })}
                </Text>
                <Text size="xs" c="dimmed">
                  {formatAssetDate(signature.signedAt)}
                  {report.status === 'APPROVED' && index === signatures.length - 1 && (
                    <> · {t('stepPosted')}</>
                  )}
                </Text>
              </>
            ) : (
              <>
                <Text size="sm" fw={600} c="dark.8" lh={1.4}>
                  {active
                    ? report.canDecide
                      ? t('journeyYourDecision')
                      : t('journeyWaiting', { roles })
                    : t('journeyUpcoming', { roles: role })}
                </Text>
                <Text size="xs" c="dimmed">
                  {active && report.canDecide
                    ? t('configuredApproverRole', { roles })
                    : active
                      ? t(
                          report.documentSource === 'UPLOADED'
                            ? 'stepVerifyDocument'
                            : 'stepSignature'
                        )
                      : t('stepUpcoming')}
                </Text>
              </>
            ),
          };
        });

  const steps: StepItem[] = [
    {
      id: 'submitted',
      state: 'done',
      children: (
        <>
          <Text size="sm" fw={600} c="dark.8" lh={1.4}>
            {t('journeySubmitted', { name: report.createdBy.name || '—' })}
          </Text>
          <Text size="xs" c="dimmed">
            {formatAssetDate(report.submittedAt)}
          </Text>
        </>
      ),
    },
    ...(approvalSteps.length > 0
      ? approvalSteps
      : [
          {
            id: 'waiting',
            state: 'waiting' as const,
            children: (
              <>
                <Text size="sm" fw={600} c="dark.8" lh={1.4}>
                  {report.canDecide ? t('journeyYourDecision') : t('journeyWaiting', { roles })}
                </Text>
                <Text size="xs" c="dimmed">
                  {report.canDecide
                    ? t('configuredApproverRole', { roles })
                    : t(
                        report.documentSource === 'UPLOADED'
                          ? 'stepVerifyDocument'
                          : 'stepSignature'
                      )}
                </Text>
              </>
            ),
          },
        ]),
  ];

  return (
    <AssetCard
      icon={IconShieldCheck}
      title={t('approvalTitle')}
      subtitle={
        waiting
          ? t(
              report.documentSource === 'UPLOADED'
                ? 'approvalWaitingVerification'
                : 'approvalWaiting'
            )
          : t(`status_${report.status}`)
      }
    >
      <Stack gap="md">
        <StepTimeline items={steps} />

        {report.status === 'REJECTED' && decider?.note && (
          <Alert color="red" radius="md" title={t('rejectReason')}>
            {decider.note}
          </Alert>
        )}

        {report.canDecide && (
          <Group justify="flex-end" gap="sm">
            <Button
              variant="default"
              radius="md"
              leftSection={<IconX size={16} />}
              onClick={() => setOpen('reject')}
            >
              {t('reject')}
            </Button>
            <Button
              radius="md"
              leftSection={<IconCheck size={16} />}
              onClick={() => setOpen('approve')}
            >
              {t(report.documentSource === 'UPLOADED' ? 'approveUploaded' : 'approve')}
            </Button>
          </Group>
        )}

        {waiting && !report.canDecide && (
          <Text size="xs" c="dimmed">
            {report.createdBy.id === me ? t('ownReportNotice') : t('notYourDecision', { roles })}
          </Text>
        )}
      </Stack>

      {open === 'approve' && <WriteOffApproveModal report={report} onClose={() => setOpen(null)} />}
      {open === 'reject' && <WriteOffRejectModal report={report} onClose={() => setOpen(null)} />}
    </AssetCard>
  );
}

export default WriteOffApprovalCard;
