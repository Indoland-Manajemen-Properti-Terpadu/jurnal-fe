import { IconFileInvoice, IconListDetails, IconTruckDelivery } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { BillSource } from '@/module/purchases/domain/purchaseDocuments';
import {
  WizardStepper,
  type WizardStep,
} from '@/module/purchases/presentation/components/shared/wizard/WizardStepper';

interface BillWizardStepsProps {
  active: number;
  source: BillSource;
  onStepClick: (step: number) => void;
}

export const BillWizardSteps = ({
  active,
  source,
  onStepClick,
}: Readonly<BillWizardStepsProps>) => {
  const { t } = useTranslation('purchases');
  const steps: WizardStep[] = [
    {
      id: 'source',
      label: t('bills.wizard.source'),
      description: t(`bills.wizard.sourceHint.${source}`),
      icon: <IconTruckDelivery size={20} />,
    },
    {
      id: 'data',
      label: t('bills.wizard.data'),
      description: t('bills.wizard.dataHint'),
      icon: <IconFileInvoice size={20} />,
    },
    {
      id: 'items',
      label: t('bills.wizard.items'),
      description: t('bills.wizard.itemsHint'),
      icon: <IconListDetails size={20} />,
    },
  ];

  return <WizardStepper steps={steps} active={active} onStepClick={onStepClick} />;
};
