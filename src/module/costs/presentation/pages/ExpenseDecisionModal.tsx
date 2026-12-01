import { Button, Group, Modal, Stack, Text, Textarea } from '@mantine/core';
import { useTranslation } from '@/i18n';

export type ExpenseDecisionAction = 'return' | 'approve' | 'reject' | 'cancel' | null;

interface ExpenseDecisionModalProps {
  action: ExpenseDecisionAction;
  reason: string;
  note: string;
  saving: boolean;
  onReasonChange: (value: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export default function ExpenseDecisionModal({
  action,
  reason,
  note,
  saving,
  onReasonChange,
  onClose,
  onConfirm,
}: ExpenseDecisionModalProps) {
  const { t, currentLanguage } = useTranslation('costs');
  const needsReason = action === 'return' || action === 'reject' || action === 'cancel';
  const title =
    action === 'return'
      ? t('detail.return')
      : action === 'approve'
        ? t('detail.approve')
        : action === 'reject'
          ? t('detail.reject')
          : t('detail.cancelDialog');

  return (
    <Modal opened={Boolean(action)} onClose={onClose} title={title} centered>
      <Stack>
        {needsReason ? (
          <Textarea
            label={action === 'return' ? t('detail.returnReason') : t('detail.confirmReason')}
            value={reason}
            onChange={(event) => onReasonChange(event.currentTarget.value)}
            minRows={3}
            required
          />
        ) : (
          <Text size="sm">{note || t('detail.approvalNote')}</Text>
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={onClose}>
            {currentLanguage === 'en' ? 'Close' : 'Tutup'}
          </Button>
          <Button
            color={action === 'reject' || action === 'cancel' ? 'red' : 'primary'}
            loading={saving}
            onClick={onConfirm}
          >
            {t('detail.confirm')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
