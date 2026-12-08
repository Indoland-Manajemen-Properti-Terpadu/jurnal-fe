import { IconDeviceFloppy } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { WizardActionBar } from '@/module/purchases/presentation/components/shared/wizard/WizardActionBar';

interface PaymentRequestWizardFooterProps {
  step: number;
  stepCount: number;
  saving: boolean;
  editing: boolean;
  stepOk: boolean;
  requirementsReady: boolean;
  onCancel: () => void;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
}

export const PaymentRequestWizardFooter = ({
  step,
  stepCount,
  saving,
  editing,
  stepOk,
  requirementsReady,
  onCancel,
  onBack,
  onNext,
  onFinish,
}: Readonly<PaymentRequestWizardFooterProps>) => {
  const { t } = useTranslation('purchases');
  return (
    <WizardActionBar
      isFirst={step === 0}
      isLast={step === stepCount - 1}
      busy={saving}
      onCancel={onCancel}
      onBack={onBack}
      onNext={onNext}
      nextDisabled={!stepOk}
      finish={{
        label: editing ? t('paymentRequests.form.saveEdit') : t('paymentRequests.form.save'),
        icon: <IconDeviceFloppy size={16} />,
        loading: saving,
        disabled: !stepOk || (step === stepCount - 1 && !requirementsReady),
        onClick: onFinish,
      }}
    />
  );
};
