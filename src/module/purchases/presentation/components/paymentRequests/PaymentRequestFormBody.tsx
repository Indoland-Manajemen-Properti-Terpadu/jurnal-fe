import { useMemo, useState } from 'react';
import { Alert, Text } from '@mantine/core';
import {
  IconCalendar,
  IconClipboardText,
  IconCoins,
  IconDeviceFloppy,
  IconListDetails,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  hasPaymentRequestErrors,
  requestableBills,
  toPaymentRequestInput,
  toPaymentRequestUpdate,
  validatePaymentRequestForm,
  type PaymentRequest,
  type PaymentRequestFormValues,
  type PaymentRequestKind,
} from '@/module/purchases/domain/paymentRequest';
import type { PartyRef } from '@/module/purchases/domain/purchaseCommon';
import { canRequestAdvancePayment } from '@/module/purchases/domain/orderAdvance';
import { sumMinor, toMinor } from '@/lib/money/money';
import { detailPath } from '@/module/purchases/presentation/components/hub/documentPaths';
import { PaymentRequestAmountFields } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestAmountFields';
import { PaymentRequestSupportingDetails } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestSupportingDetails';
import { PaymentRequestSummary } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestSummary';
import { PaymentRequestSourceFields } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestSourceFields';
import { PaymentRequestFundingFields } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestFundingFields';
import { paymentRequestSteps } from '@/module/purchases/presentation/components/paymentRequests/paymentRequestSteps';
import { FormFrame } from '@/module/purchases/presentation/components/shared/FormFrame';
import { WizardActionBar } from '@/module/purchases/presentation/components/shared/wizard/WizardActionBar';
import { WizardCard } from '@/module/purchases/presentation/components/shared/wizard/WizardCard';
import { WizardStepper } from '@/module/purchases/presentation/components/shared/wizard/WizardStepper';
import { todayIso } from '@/module/purchases/presentation/components/shared/format';
import {
  useCreatePaymentRequest,
  useCreatePaymentRequestWithAttachments,
  useUploadAttachments,
  useUpdatePaymentRequest,
} from '@/module/purchases/presentation/hooks/usePurchaseMutations';
import {
  useOpenBillsOfVendors,
  useOrders,
  usePaymentRequestFundingOptions,
} from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { usePaymentRequestVendorOptionsList } from '@/module/purchases/presentation/hooks/usePaymentRequestVendorOptionsList';
import { routes } from '@/router/routes';
import { usePaymentRequestTransferReturn } from '@/module/purchases/presentation/components/paymentRequests/usePaymentRequestTransferReturn';

const BACK = routes.purchases.payments;

interface PaymentRequestFormBodyProps {
  initial: PaymentRequestFormValues;
  initialVendor: PartyRef | null;
  /** The draft being changed; absent when creating. */
  editing?: PaymentRequest;
  backTo?: string;
}

export const PaymentRequestFormBody = ({
  initial,
  initialVendor,
  editing,
  backTo,
}: Readonly<PaymentRequestFormBodyProps>) => {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const { returnedTransferId, transferLinkFailed } = usePaymentRequestTransferReturn();
  // A settlement starts with the vendor it was opened for; the vendors are then chosen in step one.
  const [values, setValues] = useState<PaymentRequestFormValues>(() => {
    const starting =
      initial.kind === 'SETTLEMENT' && initial.vendorIds.length === 0 && initialVendor
        ? { ...initial, vendorIds: [initialVendor.id] }
        : initial;
    return {
      ...starting,
      fundingTransferJournalIds: returnedTransferId
        ? Array.from(new Set([...starting.fundingTransferJournalIds, returnedTransferId]))
        : starting.fundingTransferJournalIds,
    };
  });
  const [vendorId, setVendorId] = useState(initialVendor?.id ?? '');
  // Names of the vendors chosen, so the headers keep them while the search list changes.
  const [vendorNames, setVendorNames] = useState<Record<string, string>>(() => ({
    ...(initialVendor ? { [initialVendor.id]: initialVendor.name } : {}),
    ...Object.fromEntries(
      (editing?.vendorTotals ?? []).map((total) => [total.vendorId, total.vendorName])
    ),
  }));
  const [showErrors, setShowErrors] = useState(false);
  const [step, setStep] = useState(0);
  const [proformaFiles, setProformaFiles] = useState<File[]>([]);
  const isAdvance = values.kind === 'DP';
  const vendorOptions = usePaymentRequestVendorOptionsList(isAdvance);
  const vendorOptionsLoading = vendorOptions.isLoading;
  const vendorOptionsFailed = vendorOptions.isError;

  const create = useCreatePaymentRequest();
  const createWithAttachments = useCreatePaymentRequestWithAttachments();
  const update = useUpdatePaymentRequest();
  const upload = useUploadAttachments();
  const saving =
    create.isPending || createWithAttachments.isPending || update.isPending || upload.isPending;

  const hasVendor = isAdvance ? Boolean(vendorId) : values.vendorIds.length > 0;
  const billsQuery = useOpenBillsOfVendors(values.vendorIds, !isAdvance && hasVendor);
  const chosenVendors = values.vendorIds.map((id) => ({ id, name: vendorNames[id] ?? '' }));
  const payeeVendors = isAdvance
    ? vendorId
      ? [{ id: vendorId, name: vendorNames[vendorId] ?? initialVendor?.name ?? '' }]
      : []
    : chosenVendors;
  const ordersQuery = useOrders({ vendor: vendorId, limit: 100 }, isAdvance && Boolean(vendorId));

  // A draft already holds part of each bill, so while editing it may ask for that part again.
  const own = useMemo(
    () => Object.fromEntries((editing?.items ?? []).map((item) => [item.bill.id, item.amount])),
    [editing]
  );
  const bills = useMemo(
    () =>
      requestableBills(billsQuery.items).map((bill) => ({
        ...bill,
        requestable: sumMinor([toMinor(bill.requestable), toMinor(own[bill.id] ?? 0)]) / 100,
      })),
    [billsQuery.items, own]
  );
  const orders = (ordersQuery.data?.items ?? []).filter(
    (order) =>
      (order.id === values.purchaseOrderId && Boolean(editing)) || canRequestAdvancePayment(order)
  );
  const order = orders.find((item) => item.id === values.purchaseOrderId);
  const available =
    order && editing
      ? sumMinor([toMinor(order.advance.available), toMinor(editing.amount)]) / 100
      : order?.advance.available;

  const errors = validatePaymentRequestForm(values, {
    requestable: Object.fromEntries(bills.map((bill) => [bill.id, bill.requestable])),
    billVendor: Object.fromEntries(bills.map((bill) => [bill.id, bill.vendorId])),
    available,
  });
  const total = isAdvance
    ? typeof values.advanceAmount === 'number'
      ? values.advanceAmount
      : 0
    : sumMinor(Object.values(values.amounts).map((amount) => toMinor(amount || 0))) / 100;
  const fundingOptionsQuery = usePaymentRequestFundingOptions(total);

  const patch = (next: Partial<PaymentRequestFormValues>) =>
    setValues((current) => ({ ...current, ...next }));

  const submit = async () => {
    if (hasPaymentRequestErrors(errors) || !hasVendor) {
      setShowErrors(true);
      setStep(!hasVendor || errors.noBills || Object.keys(errors.vendors).length > 0 ? 0 : 1);
      return;
    }
    try {
      const transactionDate = editing?.date ?? todayIso();
      const doc = editing
        ? await update.mutateAsync({
            id: editing.id,
            input: toPaymentRequestUpdate(values, transactionDate),
          })
        : isAdvance && proformaFiles.length > 0
          ? await createWithAttachments.mutateAsync({
              input: toPaymentRequestInput(values, transactionDate),
              files: proformaFiles,
            })
          : await create.mutateAsync(toPaymentRequestInput(values, transactionDate));
      if (proformaFiles.length > 0 && (editing || !isAdvance)) {
        try {
          await upload.mutateAsync({ target: 'paymentRequest', id: doc.id, files: proformaFiles });
        } catch {
          navigate(detailPath('paymentRequest', doc.id));
          return;
        }
      }
      navigate(detailPath('paymentRequest', doc.id));
    } catch {
      // The mutation already reports its business or network error.
    }
  };

  const changeKind = (kind: PaymentRequestKind) => {
    setValues((current) => ({
      ...current,
      kind,
      vendorIds: [],
      amounts: {},
      purchaseOrderId: '',
      advanceAmount: '',
      paymentSchedule: '',
      depositAccountId: '',
      fundingTransferJournalIds: [],
    }));
    setProformaFiles([]);
    setVendorId('');
    setShowErrors(false);
  };

  const steps = paymentRequestSteps(t);
  const stepOk = [
    hasVendor && (isAdvance || (!errors.noBills && Object.keys(errors.vendors).length === 0)),
    (isAdvance || !errors.noBills) &&
      !errors.order &&
      !errors.advance &&
      Object.keys(errors.bills).length === 0 &&
      Object.keys(errors.vendors).length === 0,
    true,
  ];
  const next = () => {
    if (!stepOk[step]) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    setStep(step + 1);
  };
  const selectedBills = bills.filter((bill) => bill.id in values.amounts);
  const documentHintTitle =
    payeeVendors.length === 1
      ? payeeVendors[0].name
      : payeeVendors.length > 1
        ? t('paymentRequests.form.vendorCount', { count: payeeVendors.length })
        : undefined;
  const documentHint = isAdvance
    ? order?.number || t('paymentRequests.form.noDocumentSelected')
    : selectedBills.length > 0
      ? selectedBills.map((bill) => bill.number).join(', ')
      : t('paymentRequests.form.noDocumentSelected');
  const summary = (
    <PaymentRequestSummary
      isAdvance={isAdvance}
      total={total}
      bills={selectedBills}
      amounts={values.amounts}
    />
  );
  const finish = {
    label: editing ? t('paymentRequests.form.saveEdit') : t('paymentRequests.form.save'),
    icon: <IconDeviceFloppy size={16} />,
    loading: saving,
    disabled: !stepOk[step],
    onClick: submit,
  };
  const bar = (
    <WizardActionBar
      isFirst={step === 0}
      isLast={step === steps.length - 1}
      busy={saving}
      onCancel={() => navigate(backTo ?? BACK)}
      onBack={() => setStep(step - 1)}
      onNext={next}
      nextDisabled={!stepOk[step]}
      finish={finish}
    />
  );

  return (
    <FormFrame
      icon={IconCoins}
      title={
        editing
          ? t('paymentRequests.form.titleEdit', { number: editing.number })
          : t('paymentRequests.form.titleCreate')
      }
      description={t('paymentRequests.form.subtitle')}
      backTo={backTo ?? BACK}
      backLabel={t('paymentRequests.form.backToList')}
    >
      <WizardStepper steps={steps} active={step} onStepClick={setStep} />

      {step === 0 && (
        <WizardCard
          icon={<IconClipboardText size={20} />}
          title={t('paymentRequests.wizard.source')}
          description={t('paymentRequests.wizard.sourceHint')}
          hintTitle={documentHintTitle}
          hint={documentHint}
          footer={bar}
        >
          <PaymentRequestSourceFields
            isAdvance={isAdvance}
            editing={Boolean(editing)}
            vendorId={vendorId}
            initialVendor={initialVendor}
            values={values}
            selectedVendors={chosenVendors}
            bills={bills}
            hasVendor={hasVendor}
            showErrors={showErrors}
            loading={billsQuery.isLoading}
            vendorOptions={vendorOptions.options}
            vendorOptionsLoading={vendorOptionsLoading}
            vendorOptionsFailed={vendorOptionsFailed}
            onChangeKind={changeKind}
            onAdvanceVendorChange={(id, vendor) => {
              setVendorId(id ?? '');
              if (id && vendor) {
                setVendorNames((current) => ({ ...current, [id]: vendor.name }));
              }
              patch({ amounts: {}, purchaseOrderId: '', advanceAmount: '' });
            }}
            onSettlementVendorsChange={(ids, vendors) => {
              setVendorNames((current) => ({
                ...current,
                ...Object.fromEntries(vendors.map((vendor) => [vendor.id, vendor.name])),
              }));
              // A bill of a vendor that was taken off the list is no longer asked for.
              patch({
                vendorIds: ids,
                amounts: Object.fromEntries(
                  Object.entries(values.amounts).filter(([billId]) => {
                    const owner = billsQuery.items.find((bill) => bill.id === billId)?.vendor.id;
                    return owner === undefined || ids.includes(owner);
                  })
                ),
              });
            }}
            onAmountsChange={(amounts) => patch({ amounts })}
          />
        </WizardCard>
      )}

      {step === 1 && (
        <WizardCard
          icon={<IconListDetails size={20} />}
          title={
            isAdvance ? t('paymentRequests.form.orderTitle') : t('paymentRequests.wizard.amount')
          }
          description={
            isAdvance
              ? t('paymentRequests.form.orderSubtitle')
              : t('paymentRequests.wizard.amountHint')
          }
          hintTitle={documentHintTitle}
          hint={documentHint}
          summary={summary}
          footer={bar}
        >
          <PaymentRequestAmountFields
            isAdvance={isAdvance}
            editing={Boolean(editing)}
            values={values}
            errors={errors}
            showErrors={showErrors}
            bills={bills}
            vendors={chosenVendors}
            billsLoading={billsQuery.isLoading}
            orders={orders}
            ordersLoading={ordersQuery.isLoading}
            order={order}
            available={available}
            onChange={patch}
          />
        </WizardCard>
      )}

      {step === 2 && (
        <WizardCard
          icon={<IconCalendar size={20} />}
          title={t('paymentRequests.wizard.data')}
          description={t('paymentRequests.wizard.dataHint')}
          hintTitle={documentHintTitle}
          hint={documentHint}
          summary={summary}
          footer={bar}
        >
          {transferLinkFailed && (
            <Alert color="orange" variant="light" radius="md" mb="md">
              <Text size="sm">{t('paymentRequests.form.fundingTransferLinkFailed')}</Text>
            </Alert>
          )}
          <PaymentRequestFundingFields
            amount={total}
            paymentSchedule={values.paymentSchedule}
            depositAccountId={values.depositAccountId}
            fundingTransferJournalIds={values.fundingTransferJournalIds}
            fundingOptions={{
              accounts: fundingOptionsQuery.data?.accounts ?? [],
              isLoading: fundingOptionsQuery.isLoading,
              isError: fundingOptionsQuery.isError,
            }}
            existingTransfers={editing?.fundingTransferRefs}
            onPaymentScheduleChange={(paymentSchedule) => patch({ paymentSchedule })}
            onDepositAccountChange={(depositAccountId) =>
              patch({
                depositAccountId,
                ...(depositAccountId !== values.depositAccountId
                  ? { fundingTransferJournalIds: [] }
                  : {}),
              })
            }
            onFundingTransferJournalIdsChange={(fundingTransferJournalIds) =>
              patch({ fundingTransferJournalIds })
            }
          />
          <PaymentRequestSupportingDetails
            vendors={payeeVendors}
            isAdvance={isAdvance}
            attachments={editing?.attachments ?? []}
            files={proformaFiles}
            memo={values.memo}
            showErrors={showErrors && hasPaymentRequestErrors(errors)}
            hasErrors={hasPaymentRequestErrors(errors)}
            onFilesChange={setProformaFiles}
            onMemoChange={(memo) => patch({ memo })}
          />
        </WizardCard>
      )}
    </FormFrame>
  );
};
