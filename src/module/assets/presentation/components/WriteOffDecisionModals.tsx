import { useState } from 'react';
import {
  Alert,
  Anchor,
  Button,
  Checkbox,
  Group,
  Modal,
  Stack,
  Text,
  Textarea,
} from '@mantine/core';
import { IconAlertCircle, IconCheck, IconX } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { WriteOffReport } from '@/module/assets/domain/writeOff';
import { WRITE_OFF_LIMITS } from '@/module/assets/domain/writeOffRules';
import { isRefusedByServer } from '@/module/assets/infrastructure/assetApi';
import { AssetModalTitle } from '@/module/assets/presentation/components/AssetModalTitle';
import { SignaturePad } from '@/module/assets/presentation/components/SignaturePad';
import {
  useApproveWriteOff,
  useRejectWriteOff,
  writeOffErrorMessage,
} from '@/module/assets/presentation/hooks/useWriteOffQueries';

type ModalProps = { report: WriteOffReport; onClose: () => void };

/** Each approval signs the report; the final approval also posts the disposal journal. */
export function WriteOffApproveModal({ report, onClose }: Readonly<ModalProps>) {
  const { t } = useTranslation('assetWriteOffs');
  const approve = useApproveWriteOff(report.id);
  const [signature, setSignature] = useState<Blob | null>(null);
  const [verifiedDocument, setVerifiedDocument] = useState(false);
  const [note, setNote] = useState('');
  const [signatureError, setSignatureError] = useState<string | undefined>();
  const [failure, setFailure] = useState<{ message: string; refused: boolean } | null>(null);

  const submit = async () => {
    if (report.documentSource === 'GENERATED' && !signature) {
      setSignatureError(t('errSignatureRequired'));
      return;
    }
    if (report.documentSource === 'UPLOADED' && !verifiedDocument) {
      setSignatureError(t('errVerifyDocument'));
      return;
    }
    setFailure(null);
    try {
      await approve.mutateAsync({
        signature: report.documentSource === 'GENERATED' ? signature : null,
        note,
        verifiedDocument: report.documentSource === 'UPLOADED' && verifiedDocument,
      });
      onClose();
    } catch (error) {
      setFailure({ message: writeOffErrorMessage(error), refused: isRefusedByServer(error) });
    }
  };

  return (
    <Modal
      opened
      onClose={onClose}
      // While the request runs the dialog stays, so its answer is never lost.
      closeOnEscape={!approve.isPending}
      closeOnClickOutside={!approve.isPending}
      withCloseButton={!approve.isPending}
      centered
      radius="lg"
      size="lg"
      padding="lg"
      title={
        <AssetModalTitle icon={IconCheck} title={t('approveTitle')} subtitle={report.number} />
      }
    >
      <Stack gap="md">
        <Alert color="primary" variant="light" radius="md">
          <Text size="sm">
            {report.nextApprovalRoles.length
              ? t('approveConsequenceNext', { roles: report.nextApprovalRoles.join(', ') })
              : t('approveConsequence')}
          </Text>
        </Alert>
        {failure && (
          <Alert
            color="red"
            variant="light"
            radius="md"
            icon={<IconAlertCircle size={18} />}
            title={t('approveFailedTitle')}
          >
            <Text size="sm">{failure.message}</Text>
            <Text size="xs" c="dimmed" mt={4}>
              {failure.refused ? t('approveFailedHint') : t('approveUnknownHint')}
            </Text>
          </Alert>
        )}
        {report.documentSource === 'UPLOADED' ? (
          <Stack gap="sm">
            {report.sourceDocument?.url && (
              <Anchor href={report.sourceDocument.url} target="_blank" rel="noreferrer">
                {t('openUploadedDocument')}
              </Anchor>
            )}
            {report.companyDocumentNumber && (
              <Text size="sm">
                {t('companyDocumentNumberLabel')}: {report.companyDocumentNumber}
              </Text>
            )}
            <Checkbox
              label={t('verifyDocumentLabel')}
              checked={verifiedDocument}
              onChange={(event) => {
                setVerifiedDocument(event.currentTarget.checked);
                setSignatureError(undefined);
              }}
              error={signatureError}
            />
          </Stack>
        ) : (
          <SignaturePad
            value={signature}
            onChange={(next) => {
              setSignature(next);
              setSignatureError(undefined);
            }}
            label={t('signatureLabel')}
            error={signatureError}
          />
        )}
        <Textarea
          label={t('approveNoteLabel')}
          autosize
          minRows={2}
          value={note}
          onChange={(event) => setNote(event.currentTarget.value)}
        />
        <Group justify="flex-end" gap="sm">
          <Button variant="default" radius="md" onClick={onClose} disabled={approve.isPending}>
            {t('cancel')}
          </Button>
          <Button radius="md" loading={approve.isPending} onClick={submit}>
            {t(report.nextApprovalRoles.length ? 'approveSubmitNext' : 'approveSubmit')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

/** Rejecting needs a reason the submitter will read; nothing is posted. */
export function WriteOffRejectModal({ report, onClose }: Readonly<ModalProps>) {
  const { t } = useTranslation('assetWriteOffs');
  const reject = useRejectWriteOff(report.id);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [failure, setFailure] = useState<string | null>(null);

  const submit = async () => {
    if (reason.trim().length < WRITE_OFF_LIMITS.rejectReasonMin) {
      setError(t('errReasonShort'));
      return;
    }
    setFailure(null);
    try {
      await reject.mutateAsync(reason);
      onClose();
    } catch (cause) {
      setFailure(writeOffErrorMessage(cause));
    }
  };

  return (
    <Modal
      opened
      onClose={onClose}
      closeOnEscape={!reject.isPending}
      closeOnClickOutside={!reject.isPending}
      withCloseButton={!reject.isPending}
      centered
      radius="lg"
      padding="lg"
      title={<AssetModalTitle icon={IconX} title={t('rejectTitle')} subtitle={report.number} />}
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {t('rejectBody')}
        </Text>
        {failure && (
          <Alert color="red" variant="light" radius="md" icon={<IconAlertCircle size={18} />}>
            {failure}
          </Alert>
        )}
        <Textarea
          label={t('rejectReasonLabel')}
          placeholder={t('rejectReasonPlaceholder')}
          withAsterisk
          autosize
          minRows={3}
          data-autofocus
          value={reason}
          onChange={(event) => {
            setReason(event.currentTarget.value);
            setError(undefined);
          }}
          error={error}
        />
        <Group justify="flex-end" gap="sm">
          <Button variant="default" radius="md" onClick={onClose} disabled={reject.isPending}>
            {t('cancel')}
          </Button>
          <Button radius="md" color="red" loading={reject.isPending} onClick={submit}>
            {t('rejectSubmit')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
