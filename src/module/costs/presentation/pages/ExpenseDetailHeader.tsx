import {
  ActionIcon,
  Badge,
  Button,
  CopyButton,
  Group,
  Menu,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconCheck,
  IconCopy,
  IconCoins,
  IconDotsVertical,
  IconReceipt2,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  expenseStatusKey,
  latestRejectedPaymentRequest,
  type Expense,
} from '@/module/costs/domain/expense';
import { expenseStatusTone, formatExpenseAmount } from '@/module/costs/presentation/format';
import { routes } from '@/router/routes';

interface ExpenseDetailHeaderProps {
  expense: Expense;
  saving: boolean;
  canEdit: boolean;
  canSubmit: boolean;
  canCreatePaymentRequest: boolean;
  canVerify: boolean;
  onVerify: () => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export default function ExpenseDetailHeader({
  expense,
  saving,
  canEdit,
  canSubmit,
  canCreatePaymentRequest,
  canVerify,
  onVerify,
  onSubmit,
  onCancel,
}: Readonly<ExpenseDetailHeaderProps>) {
  const { t, currentLanguage } = useTranslation('costs');
  const navigate = useNavigate();
  const statusText =
    expense.expenseStage === 'POSTED'
      ? t(`status.${expenseStatusKey(expense)}`)
      : t(`status.${expense.expenseStage}`);
  const waiting = expense.pendingApprovers[0];
  const approvalTotal = (expense.approvalStage ?? 0) + expense.pendingApprovers.length;
  const hasRejectedRequest = Boolean(latestRejectedPaymentRequest(expense.paymentRequestRefs));
  const stageStatusText =
    expense.expenseStage === 'PENDING_APPROVAL' && waiting
      ? `${statusText} · ${waiting.name} (${(expense.approvalStage ?? 0) + 1}/${approvalTotal})`
      : statusText;

  return (
    <Stack gap="sm">
      <Button
        variant="subtle"
        color="dark"
        size="sm"
        w="fit-content"
        leftSection={<IconArrowLeft size={16} />}
        onClick={() => navigate(routes.costs.main)}
      >
        {t('detail.back')}
      </Button>

      <Paper withBorder radius="lg" p={{ base: 'md', sm: 'lg' }} bg="white">
        <Group justify="space-between" align="flex-start" gap="lg" wrap="wrap">
          <Group align="flex-start" gap="md" wrap="nowrap" style={{ minWidth: 0 }}>
            <ThemeIcon
              size={48}
              radius="md"
              variant="filled"
              color="primary"
              style={{ flexShrink: 0 }}
            >
              <IconReceipt2 size={24} />
            </ThemeIcon>
            <Stack gap={4} style={{ minWidth: 0 }}>
              <Group gap="xs" align="center">
                <Title order={3}>{expense.transactionNumber || t('detail.title')}</Title>
                {expense.transactionNumber && (
                  <CopyButton value={window.location.href} timeout={1500}>
                    {({ copied, copy }) => (
                      <Button
                        variant="subtle"
                        color="gray"
                        size="xs"
                        leftSection={copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                        onClick={copy}
                        aria-label={t('detail.copyLink')}
                      >
                        {copied ? t('detail.linkCopied') : t('detail.copyLink')}
                      </Button>
                    )}
                  </CopyButton>
                )}
                <Badge color={expenseStatusTone(expenseStatusKey(expense))} variant="light">
                  {stageStatusText}
                </Badge>
                {expense.paidDirect && (
                  <Badge color="gray" variant="light">
                    {t('form.paidDirect')}
                  </Badge>
                )}
              </Group>
              <Group gap="xs" wrap="wrap">
                <Text size="sm" fw={600}>
                  {expense.vendor?.name || '—'}
                </Text>
                <Text size="sm" c="dimmed">
                  · {formatExpenseAmount(expense.total, currentLanguage)}
                </Text>
              </Group>
            </Stack>
          </Group>

          <Group gap="xs" justify="flex-end" ml="auto">
            {canVerify && (
              <Button disabled={saving} leftSection={<IconCheck size={16} />} onClick={onVerify}>
                {t('detail.verifyAction')}
              </Button>
            )}
            {canEdit && (
              <Button
                variant="default"
                onClick={() => navigate(routes.costs.edit.replace(':id', expense.id))}
              >
                {t('detail.edit')}
              </Button>
            )}
            {canSubmit && (
              <Button loading={saving} onClick={onSubmit}>
                {t('form.submit')}
              </Button>
            )}
            {canCreatePaymentRequest && (
              <Button
                leftSection={<IconCoins size={16} />}
                onClick={() =>
                  navigate(
                    `${routes.purchases.paymentRequestAdd}?bill=${encodeURIComponent(expense.id)}`
                  )
                }
              >
                {hasRejectedRequest ? t('detail.requestPaymentAgain') : t('detail.requestPayment')}
              </Button>
            )}
            {expense.canVoid && expense.status !== 'PAID' && (
              <Menu position="bottom-end" shadow="md">
                <Menu.Target>
                  <ActionIcon variant="default" size="lg" aria-label={t('detail.moreActions')}>
                    <IconDotsVertical size={18} />
                  </ActionIcon>
                </Menu.Target>
                <Menu.Dropdown>
                  <Menu.Item color="red" onClick={onCancel}>
                    {t('detail.cancel')}
                  </Menu.Item>
                </Menu.Dropdown>
              </Menu>
            )}
          </Group>
        </Group>
      </Paper>
    </Stack>
  );
}
