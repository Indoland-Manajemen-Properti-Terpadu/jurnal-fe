import { Alert, Group, Stack, Text, Textarea } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { Procurement } from '@/module/purchases/domain/procurement';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';

interface ProcurementRejectionStatusProps {
  procurement: Procurement;
  revisionNote: string;
}

/** Shows the latest rejection and the changes attached to a resubmitted procurement. */
export const ProcurementRejectionStatus = ({
  procurement,
  revisionNote,
}: Readonly<ProcurementRejectionStatusProps>) => {
  const { t } = useTranslation('purchases');
  const lastRejection = procurement.rejections.at(-1);
  const rejectKind = procurement.rejectKind ?? lastRejection?.kind ?? 'REVISION';

  const rejectedReason =
    lastRejection?.reason ||
    procurement.approval.rejectionReason ||
    t('procurement.rejected.noReason');
  const currentWinnerId =
    procurement.winnerId ??
    (procurement.route === 'SINGLE' ? (procurement.quotes[0]?.vendor.id ?? null) : null);
  const currentWinner = procurement.quotes.find((quote) => quote.vendor.id === currentWinnerId);
  const currentTotal = currentWinner ? (procurement.totals[currentWinner.id]?.total ?? null) : null;
  const vendorName = (id: string | null) =>
    id ? (procurement.quotes.find((quote) => quote.vendor.id === id)?.vendor.name ?? id) : '—';

  const rejectionRows: [string, string][] = lastRejection
    ? [
        [
          t('procurement.reject.previousRejection'),
          `${t(`procurement.reject.${lastRejection.kind === 'VENDOR' ? 'vendor' : 'revision'}`)}: ${lastRejection.reason}`,
        ],
        [t('procurement.reject.note'), revisionNote.trim() || t('procurement.reject.notRecorded')],
        [
          t('procurement.reject.vendorLabel'),
          `${vendorName(lastRejection.winningVendorId)} → ${vendorName(currentWinnerId)}`,
        ],
        ...(lastRejection.total !== null && currentTotal !== null
          ? [
              [
                t('procurement.reject.total'),
                lastRejection.total === currentTotal
                  ? t('procurement.reject.totalUnchanged', { amount: formatAmount(currentTotal) })
                  : `${formatAmount(lastRejection.total)} → ${formatAmount(currentTotal)}`,
              ] as [string, string],
            ]
          : []),
      ]
    : [];

  return (
    <>
      {procurement.status === 'REJECTED' && (
        <Alert
          color="red"
          radius="md"
          title={t('procurement.reject.statusTitle', {
            kind: t(`procurement.reject.${rejectKind === 'VENDOR' ? 'vendor' : 'revision'}`),
          })}
        >
          <Text size="sm">{rejectedReason}</Text>
          <Text size="xs" mt="xs">
            {t(
              rejectKind === 'VENDOR'
                ? 'procurement.reject.vendorNext'
                : 'procurement.reject.revisionNext'
            )}
          </Text>
        </Alert>
      )}
      {procurement.status === 'SUBMITTED' && lastRejection && (
        <Alert
          color="blue"
          radius="md"
          title={t('procurement.reject.resubmittedTitle', {
            revision: procurement.rejections.length,
          })}
        >
          <Stack gap={4}>
            {rejectionRows.map(([label, value]) => (
              <Group key={label} gap="xs" wrap="nowrap" align="flex-start">
                <Text size="xs" c="dimmed" w={130} style={{ flexShrink: 0 }}>
                  {label}
                </Text>
                <Text size="xs" style={{ minWidth: 0, whiteSpace: 'pre-wrap' }}>
                  {value}
                </Text>
              </Group>
            ))}
          </Stack>
        </Alert>
      )}
    </>
  );
};

interface ProcurementRevisionNoteFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Required explanation attached to the next submission after a rejection. */
export const ProcurementRevisionNoteField = ({
  value,
  onChange,
}: Readonly<ProcurementRevisionNoteFieldProps>) => {
  const { t } = useTranslation('purchases');
  return (
    <Textarea
      label={t('procurement.reject.revisionNote')}
      placeholder={t('procurement.reject.revisionNotePlaceholder')}
      description={t('procurement.reject.revisionNoteDescription')}
      withAsterisk
      minRows={2}
      autosize
      maxLength={1000}
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  );
};
