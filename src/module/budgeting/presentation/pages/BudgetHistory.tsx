import { Badge, Divider, Group, Paper, Stack, Text, ThemeIcon, Timeline } from '@mantine/core';
import { IconCheck, IconHistory, IconX } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Budget, BudgetApprovalEvent } from '../../domain/budget';
import { buildBudgetHistory } from '../../domain/budgetHistory';
import { BudgetHistoryChanges } from './BudgetHistoryChanges';
import classes from './BudgetHistory.module.css';

type Props = {
  budget: Budget;
  accountOptions: { value: string; label: string }[];
  money: (value: number) => string;
  currentLanguage: string;
};

export function BudgetHistory({ budget, accountOptions, money, currentLanguage }: Props) {
  const { t } = useTranslation('budgeting');
  const { items, pending } = buildBudgetHistory(budget);
  const locale = currentLanguage === 'id' ? 'id-ID' : 'en-US';
  const revisionLabel = (revision: number) =>
    revision > 1 ? t('revision', { revision }) : t('initialBudget');
  const eventTitle = (event: BudgetApprovalEvent) => {
    if (event.type === 'CREATED') return t('timelineCreated');
    if (event.type === 'SUBMITTED') return t('timelineSubmitted');
    if (event.type === 'REJECTED') return t('timelineRejected');
    return event.levelName
      ? t('timelineApproved', { level: event.levelName })
      : t('timelineApprovedSimple');
  };
  const dateTime = (value: string) => {
    const date = new Date(value);
    return Number.isFinite(date.getTime())
      ? new Intl.DateTimeFormat(locale, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(date)
      : '';
  };

  return (
    <Paper component="section" aria-label={t('history')} withBorder radius="lg" p={0}>
      <Group justify="space-between" px="lg" py="lg" wrap="wrap" gap="sm">
        <Group gap="sm" wrap="nowrap">
          <ThemeIcon size={32} radius="sm" color="primary" variant="light">
            <IconHistory size={16} />
          </ThemeIcon>
          <Stack gap={2}>
            <Text size="sm" fw={700}>
              {t('history')}
            </Text>
            <Text size="xs" c="primary">
              {t('historyHelp')}
            </Text>
          </Stack>
        </Group>
        <Text size="xs" c="primary" style={{ whiteSpace: 'nowrap' }}>
          {t('activityCount', { count: items.length })}
        </Text>
      </Group>
      <Divider />
      {items.length === 0 && !pending ? (
        <Text size="sm" c="dimmed" p="lg">
          {t('historyEmpty')}
        </Text>
      ) : (
        <Timeline
          active={items.length - 1}
          bulletSize={26}
          lineWidth={2}
          color="secondary.8"
          pl={{ base: 34, sm: 36 }}
          pr="lg"
          py="lg"
          classNames={{ root: classes.timeline, itemBody: classes.itemBody }}
        >
          {items.map(({ event, revision, isRevision, effective, changes }) => (
            <Timeline.Item
              key={event.id}
              bullet={
                <ThemeIcon
                  size={26}
                  radius="xl"
                  color={event.type === 'REJECTED' ? 'red' : 'secondary.8'}
                >
                  {event.type === 'REJECTED' ? <IconX size={14} /> : <IconCheck size={14} />}
                </ThemeIcon>
              }
              title={
                <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs">
                  <Group gap="xs">
                    <Text size="sm" fw={700}>
                      {eventTitle(event)}
                    </Text>
                    {effective && (
                      <Badge color="green" variant="light" size="xs" tt="none">
                        {t('effective')}
                      </Badge>
                    )}
                  </Group>
                  <Text size="xs" c="primary">
                    {dateTime(event.at)}
                  </Text>
                </Group>
              }
            >
              <Text size="xs" c="primary">
                {event.type === 'SUBMITTED' && `${revisionLabel(revision)} · `}
                {event.actorName || t('actorUnavailable')}
                {event.roleName ? ` · ${event.roleName}` : ''}
              </Text>
              {event.note && (
                <Paper bg="gray.0" radius="sm" p="sm" mt="sm">
                  <Text size="xs" fw={600}>
                    {event.type === 'SUBMITTED' && isRevision ? t('revisionReason') : t('note')}
                  </Text>
                  <Text size="sm" mt={4}>
                    {event.note}
                  </Text>
                </Paper>
              )}
              {changes && (
                <BudgetHistoryChanges
                  changes={changes}
                  accountOptions={accountOptions}
                  money={money}
                />
              )}
            </Timeline.Item>
          ))}
          {pending && (
            <Timeline.Item
              bullet={
                <Text size="xs" fw={600}>
                  {pending.revision}
                </Text>
              }
              classNames={{ itemBullet: classes.pendingBullet }}
              title={
                <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                  <Text size="sm" fw={700}>
                    {t('timelinePending', { level: pending.name })}
                  </Text>
                  <Badge color="orange" variant="light" size="xs" tt="none">
                    {t('waiting')}
                  </Badge>
                </Group>
              }
            >
              <Text size="xs" c="primary">
                {revisionLabel(pending.revision)}
              </Text>
            </Timeline.Item>
          )}
        </Timeline>
      )}
    </Paper>
  );
}
