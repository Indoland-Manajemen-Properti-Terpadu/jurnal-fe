import { IconHistory } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { ActivityEntry } from '@/module/purchases/domain/activityLog';
import { DecisionLogTimeline } from '@/module/purchases/presentation/components/shared/DecisionLogTimeline';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';

/** Who did what to the document, in the order it happened: made, sent, approved, rejected, cancelled. */
export const ApprovalLogCard = ({ entries }: Readonly<{ entries: ActivityEntry[] }>) => {
  const { t } = useTranslation('purchases');
  return (
    <SectionCard
      icon={IconHistory}
      title={t('approval.log.title')}
      subtitle={t('approval.log.subtitle')}
    >
      <DecisionLogTimeline entries={entries} />
    </SectionCard>
  );
};
