import { Stack, Text } from '@mantine/core';
import { IconCalendar } from '@tabler/icons-react';
import type { PaymentStageLabel } from '@/module/purchases/domain/purchaseCommon';
import { useTranslation } from '@/i18n';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';

export const PaymentStagesList = ({ stages }: Readonly<{ stages: PaymentStageLabel[] }>) =>
  stages.length > 0 ? (
    <Stack gap={4}>
      {stages.map((stage, index) => (
        <Text key={`${stage.label}-${index}`} size="sm">
          {stage.label}
        </Text>
      ))}
    </Stack>
  ) : null;

export const PaymentStagesCard = ({ stages }: Readonly<{ stages: PaymentStageLabel[] }>) => {
  const { t } = useTranslation('purchases');
  if (stages.length === 0) return null;

  return (
    <SectionCard icon={IconCalendar} title={t('shared.paymentStagesTitle')}>
      <PaymentStagesList stages={stages} />
    </SectionCard>
  );
};
