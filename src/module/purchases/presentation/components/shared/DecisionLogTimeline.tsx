import { Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { type ActivityEntry, activityTone } from '@/module/purchases/domain/activityLog';
import {
  Timeline,
  type TimelineItem,
} from '@/module/purchases/presentation/components/shared/Timeline';
import { dateFormatV1 } from '@/utils/formatDate';

const LABEL_COLOR = {
  positive: 'green.8',
  warning: 'orange.8',
  negative: 'red.8',
  neutral: undefined,
} as const;

/** One event layout for every purchasing document's decision history. */
export const DecisionLogTimeline = ({
  entries,
  followingItems = [],
}: Readonly<{ entries: ActivityEntry[]; followingItems?: TimelineItem[] }>) => {
  const { t } = useTranslation('purchases');

  if (entries.length === 0 && followingItems.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        {t('approval.log.empty')}
      </Text>
    );
  }

  const events: TimelineItem[] = entries.map((entry, index) => {
    const tone = activityTone(entry.action);
    const actor = entry.byName
      ? `${entry.byName}${entry.roleName ? ` (${entry.roleName})` : ''}`
      : entry.roleName;
    const actorAndStage =
      actor && entry.stageLabel
        ? t('approval.log.fromStage', { actor, stage: entry.stageLabel })
        : actor || entry.stageLabel;
    const label =
      entry.step !== null && entry.totalSteps !== null
        ? `${entry.label} ${t('approval.log.step', { step: entry.step, total: entry.totalSteps })}`
        : entry.label;

    return {
      id: entry.id,
      state: index === entries.length - 1 && followingItems.length === 0 ? 'latest' : 'done',
      tone,
      children: (
        <>
          <Text size="sm" fw={700} c={LABEL_COLOR[tone ?? 'neutral']}>
            {label}
          </Text>
          {actorAndStage && (
            <Text size="xs" c="dimmed">
              {actorAndStage}
            </Text>
          )}
          {entry.at && (
            <Text size="xs" c="dimmed">
              {dateFormatV1(entry.at, 'D MMM YYYY, HH:mm')}
            </Text>
          )}
          {entry.note && (
            <Text size="sm" mt={2}>
              {entry.note}
            </Text>
          )}
        </>
      ),
    };
  });

  return <Timeline items={[...events, ...followingItems]} />;
};
