import { useState } from 'react';
import { Alert, Button, Group, Select, Stack, Text, Textarea } from '@mantine/core';
import { IconCheck, IconInfoCircle } from '@tabler/icons-react';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { useTranslation } from '@/i18n';
import { useMyGrants } from '@/module/user-management';
import type { SaleReturn } from '@/module/sales/domain/saleReturn';
import { useApproveReturn, useRejectReturn } from '../../hooks/useReturnMutations';

const REASONS = ['quantity', 'invoice', 'settlement', 'documents'] as const;

/** The configured approver's controls live in the detail header, as in the reference. */
export function ReturnDecisionActions({ ret }: Readonly<{ ret: SaleReturn }>) {
  const { t } = useTranslation('salesReturns');
  const { can, isReady } = useMyGrants();
  const approve = useApproveReturn();
  const reject = useRejectReturn();
  const [opened, setOpened] = useState(false);
  const [reason, setReason] = useState<string>('quantity');
  const [note, setNote] = useState('');
  if (
    ret.status !== 'PENDING_APPROVAL' ||
    !ret.canDecide ||
    !isReady ||
    !can('JP-SALES-RETURN-APPROVAL', 'update')
  ) {
    return null;
  }
  const busy = approve.isPending || reject.isPending;
  const close = () => {
    setOpened(false);
    setNote('');
    setReason('quantity');
  };
  const submitReject = async () => {
    try {
      await reject.mutateAsync({
        id: ret.id,
        reason: `${t(`approval.reasons.${reason}`)}${note.trim() ? ` — ${note.trim()}` : ''}`,
      });
      close();
    } catch {
      /* The mutation reports the failure and preserves the dialog. */
    }
  };
  return (
    <>
      <Group gap="xs">
        <Button variant="default" disabled={busy} onClick={() => setOpened(true)}>
          {t('approval.reject')}
        </Button>
        <Button
          leftSection={<IconCheck size={16} />}
          loading={approve.isPending}
          disabled={reject.isPending}
          onClick={() => approve.mutate({ id: ret.id, approvalStage: ret.approvalStage ?? 0 })}
        >
          {t('approval.approve')}
        </Button>
      </Group>
      <ModalFrame
        opened={opened}
        onClose={close}
        title={t('approval.reject')}
        description={t('approval.returnToMaker', { number: ret.transactionNumber })}
        footer={
          <>
            <Button variant="default" disabled={busy} onClick={close}>
              {t('form.actions.cancel')}
            </Button>
            <Button color="red" loading={reject.isPending} onClick={submitReject}>
              {t('approval.reject')}
            </Button>
          </>
        }
      >
        <Stack gap="md">
          <Select
            label={t('approval.rejectionReason')}
            value={reason}
            onChange={(value) => value && setReason(value)}
            allowDeselect={false}
            data={REASONS.map((value) => ({ value, label: t(`approval.reasons.${value}`) }))}
          />
          <Textarea
            label={t('approval.extraNote')}
            value={note}
            onChange={(event) => setNote(event.currentTarget.value)}
            minRows={3}
          />
        </Stack>
      </ModalFrame>
    </>
  );
}

/** Pending and rejected notices reflect the saved plan; no fixed job title is assumed. */
export function ReturnApprovalCard({ ret }: Readonly<{ ret: SaleReturn }>) {
  const { t } = useTranslation('salesReturns');
  if (ret.status !== 'PENDING_APPROVAL' && ret.status !== 'REJECTED') return null;
  const pending = ret.status === 'PENDING_APPROVAL';
  return (
    <Alert
      radius="md"
      color={pending ? 'blue' : 'red'}
      variant="light"
      icon={<IconInfoCircle size={18} />}
      title={t(pending ? 'approval.title' : 'approval.rejectedTitle')}
    >
      <Text size="sm">{pending ? t('detail.pendingNote') : ret.rejectionReason}</Text>
      {pending &&
        (ret.pendingApprovers ?? []).map((level, index) => (
          <Text key={`${index}-${level.name}`} size="sm" mt={4}>
            {level.name}:{' '}
            {level.roles
              .map((role) => `${role.name}${role.approved ? ' ✓' : ''}`)
              .join(level.mode === 'ALL' ? t('approval.and') : t('approval.or'))}
          </Text>
        ))}
    </Alert>
  );
}
