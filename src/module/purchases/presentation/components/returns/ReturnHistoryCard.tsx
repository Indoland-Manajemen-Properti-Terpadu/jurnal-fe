import { Text } from '@mantine/core';
import { IconHistory } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { ActivityEntry } from '@/module/purchases/domain/activityLog';
import { DecisionLogTimeline } from '@/module/purchases/presentation/components/shared/DecisionLogTimeline';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';

/** The events recorded for a return, in the order they happened. */
export const ReturnHistoryCard = ({ entries }: Readonly<{ entries: ActivityEntry[] }>) => {
  const { t } = useTranslation('purchases');
  const history = entries.map((entry) => {
    const action = entry.action.toUpperCase();
    const label = action.includes('CREAT')
      ? t('returns.detail.history.created')
      : action.includes('POST')
        ? t('returns.detail.history.posted')
        : action.includes('REFUND')
          ? t('returns.detail.history.refund')
          : action.includes('VOID')
            ? t('returns.detail.history.void')
            : entry.label;
    return { ...entry, label };
  });

  return (
    <SectionCard
      icon={IconHistory}
      title={t('returns.detail.historyTitle')}
      subtitle={t('returns.detail.historySubtitle')}
    >
      {history.length > 0 ? (
        <DecisionLogTimeline entries={history} />
      ) : (
        <Text size="sm" c="dimmed">
          {t('returns.detail.historyEmpty')}
        </Text>
      )}
    </SectionCard>
  );
};
