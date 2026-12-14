import { Alert, SimpleGrid, Stack } from '@mantine/core';
import { IconCoins, IconInfoCircle, IconReceipt2 } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type {
  PaymentRequestFormValues,
  PaymentRequestFormKind,
  RequestableBill,
} from '@/module/purchases/domain/paymentRequest';
import type { PartyRef } from '@/module/purchases/domain/purchaseCommon';
import { RequestableBillsSelector } from '@/module/purchases/presentation/components/paymentRequests/RequestableBillsSelector';
import {
  SupplierMultiSelect,
  SupplierSelect,
} from '@/module/purchases/presentation/components/shared/LookupSelects';
import { ChoiceCard } from '@/module/purchases/presentation/components/shared/wizard/ChoiceCard';

interface PaymentRequestSourceFieldsProps {
  isAdvance: boolean;
  editing: boolean;
  vendorId: string;
  initialVendor: PartyRef | null;
  values: PaymentRequestFormValues;
  selectedVendors: Pick<PartyRef, 'id' | 'name'>[];
  vendorOptions: Pick<PartyRef, 'id' | 'name'>[];
  vendorOptionsLoading: boolean;
  vendorOptionsFailed: boolean;
  bills: RequestableBill[];
  hasVendor: boolean;
  showErrors: boolean;
  loading: boolean;
  onChangeKind: (kind: PaymentRequestFormKind) => void;
  onAdvanceVendorChange: (id: string | null, vendor: PartyRef | null) => void;
  onSettlementVendorsChange: (ids: string[], vendors: Pick<PartyRef, 'id' | 'name'>[]) => void;
  onAmountsChange: (amounts: PaymentRequestFormValues['amounts']) => void;
}

export const PaymentRequestSourceFields = ({
  isAdvance,
  editing,
  vendorId,
  initialVendor,
  values,
  selectedVendors,
  vendorOptions,
  vendorOptionsLoading,
  vendorOptionsFailed,
  bills,
  hasVendor,
  showErrors,
  loading,
  onChangeKind,
  onAdvanceVendorChange,
  onSettlementVendorsChange,
  onAmountsChange,
}: Readonly<PaymentRequestSourceFieldsProps>) => {
  const { t } = useTranslation('purchases');

  return (
    <Stack gap="lg">
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <ChoiceCard
          icon={<IconReceipt2 size={18} />}
          title={t('paymentRequests.kinds.SETTLEMENT')}
          description={t('paymentRequests.wizard.settlementDesc')}
          selected={!isAdvance}
          disabled={editing}
          onSelect={() => onChangeKind('SETTLEMENT')}
        />
        <ChoiceCard
          icon={<IconCoins size={18} />}
          title={t('paymentRequests.kinds.DP')}
          description={t('paymentRequests.wizard.advanceDesc')}
          selected={isAdvance}
          disabled={editing}
          onSelect={() => onChangeKind('DP')}
        />
      </SimpleGrid>
      {isAdvance ? (
        <SupplierSelect
          withAsterisk
          label={t('paymentRequests.form.vendor')}
          value={vendorId || null}
          selected={initialVendor}
          disabled={editing}
          options={vendorOptions}
          optionsLoading={vendorOptionsLoading}
          emptyOptionsMessage={t('paymentRequests.form.noEligibleVendors')}
          description={
            editing
              ? t('paymentRequests.form.vendorLocked')
              : t('paymentRequests.wizard.vendorHint')
          }
          error={showErrors && !vendorId ? t('paymentRequests.form.vendorRequired') : undefined}
          onChange={onAdvanceVendorChange}
        />
      ) : (
        <SupplierMultiSelect
          withAsterisk
          label={t('paymentRequests.form.vendors')}
          description={t('paymentRequests.wizard.vendorsHint')}
          value={values.vendorIds}
          selected={selectedVendors}
          options={vendorOptions}
          optionsLoading={vendorOptionsLoading}
          emptyOptionsMessage={t('paymentRequests.form.noEligibleVendors')}
          error={showErrors && !hasVendor ? t('paymentRequests.form.vendorRequired') : undefined}
          onChange={onSettlementVendorsChange}
        />
      )}
      {!isAdvance && (
        <RequestableBillsSelector
          bills={bills}
          values={values}
          vendors={selectedVendors}
          showErrors={showErrors}
          hasSelectedVendor={hasVendor}
          loading={loading}
          onChange={onAmountsChange}
        />
      )}
      {!hasVendor && (
        <Alert color="blue" variant="light" radius="md" icon={<IconInfoCircle size={16} />}>
          {t('paymentRequests.form.pickVendorFirst')}
        </Alert>
      )}
      {vendorOptionsFailed && (
        <Alert color="red" variant="light" radius="md" icon={<IconInfoCircle size={16} />}>
          {t('paymentRequests.form.vendorOptionsFailed')}
        </Alert>
      )}
    </Stack>
  );
};
