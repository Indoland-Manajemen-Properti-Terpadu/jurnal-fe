import { useMemo, useState } from 'react';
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
  usePaymentRequestVendorOptions,
} from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { routes } from '@/router/routes';

const BACK = routes.purchases.payments;

interface PaymentRequestFormBodyProps {
  initial: PaymentRequestFormValues;
  initialVendor: PartyRef | null;
  /** A specific DP invoice being paid through a settlement request. */
  advanceBillId?: string;
  /** The draft being changed; absent when creating. */
  editing?: PaymentRequest;
  backTo?: string;
}

export const PaymentRequestFormBody = ({
  initial,
  initialVendor,
  advanceBillId,
  editing,
  backTo,
}: Readonly<PaymentRequestFormBodyProps>) => {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  // A settlement starts with the vendor it was opened for; the vendors are then chosen in step one.
  const [values, setValues] = useState<PaymentRequestFormValues>(() =>
    initial.kind === 'SETTLEMENT' && initial.vendorIds.length === 0 && initialVendor
      ? { ...initial, vendorIds: [initialVendor.id] }
      : initial
  );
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
  const isAdvanceOrder = values.kind === 'DP';
  const isAdvanceBill = Boolean(advanceBillId);
  const isAdvanceSource = isAdvanceOrder || isAdvanceBill;
  const regularVendorOptionsQuery = usePaymentRequestVendorOptions('REGULAR', !isAdvanceSource);
  const advanceVendorOptionsQuery = usePaymentRequestVendorOptions('ADVANCE');
  const vendorOptions = useMemo(() => {
    const vendorsById = new Map<string, Pick<PartyRef, 'id' | 'name'>>();
    const sources = isAdvanceSource
      ? [advanceVendorOptionsQuery.data ?? []]
      : [regularVendorOptionsQuery.data ?? [], advanceVendorOptionsQuery.data ?? []];

    for (const vendors of sources) {
      for (const vendor of vendors) {
        if (!vendorsById.has(vendor.id)) vendorsById.set(vendor.id, vendor);
      }
    }

    return Array.from(vendorsById.values());
  }, [advanceVendorOptionsQuery.data, isAdvanceSource, regularVendorOptionsQuery.data]);
  const vendorOptionsLoading = isAdvanceSource
    ? advanceVendorOptionsQuery.isLoading
    : regularVendorOptionsQuery.isLoading || advanceVendorOptionsQuery.isLoading;
  const vendorOptionsFailed = isAdvanceSource
    ? advanceVendorOptionsQuery.isError
    : regularVendorOptionsQuery.isError || advanceVendorOptionsQuery.isError;

  const create = useCreatePaymentRequest();
  const createWithAttachments = useCreatePaymentRequestWithAttachments();
  const update = useUpdatePaymentRequest();
  const upload = useUploadAttachments();
  const saving =
    create.isPending || createWithAttachments.isPending || update.isPending || upload.isPending;

  const hasVendor = isAdvanceOrder ? Boolean(vendorId) : values.vendorIds.length > 0;
  const billsQuery = useOpenBillsOfVendors(values.vendorIds, !isAdvanceOrder && hasVendor);
  const chosenVendors = values.vendorIds.map((id) => ({ id, name: vendorNames[id] ?? '' }));
  const payeeVendors = isAdvanceOrder
    ? vendorId
      ? [{ id: vendorId, name: vendorNames[vendorId] ?? initialVendor?.name ?? '' }]
      : []
    : chosenVendors;
  const ordersQuery = useOrders(
    { vendor: vendorId, limit: 100 },
    isAdvanceOrder && Boolean(vendorId)
  );

  // A draft already holds part of each bill, so while editing it may ask for that part again.
  const own = useMemo(
    () => Object.fromEntries((editing?.items ?? []).map((item) => [item.bill.id, item.amount])),
    [editing]
  );
  const bills = useMemo(
    () =>
      requestableBills(billsQuery.items)
        .filter((bill) => !advanceBillId || bill.id === advanceBillId)
        .map((bill) => ({
          ...bill,
          requestable: sumMinor([toMinor(bill.requestable), toMinor(own[bill.id] ?? 0)]) / 100,
        })),
    [advanceBillId, billsQuery.items, own]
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
  const total = isAdvanceOrder
    ? typeof values.advanceAmount === 'number'
      ? values.advanceAmount
      : 0
    : sumMinor(Object.values(values.amounts).map((amount) => toMinor(amount || 0))) / 100;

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
        : isAdvanceOrder && proformaFiles.length > 0
          ? await createWithAttachments.mutateAsync({
              input: toPaymentRequestInput(values, transactionDate),
              files: proformaFiles,
            })
          : await create.mutateAsync(toPaymentRequestInput(values, transactionDate));
      if (proformaFiles.length > 0 && (editing || !isAdvanceOrder)) {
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
    }));
    setProformaFiles([]);
    setVendorId('');
    setShowErrors(false);
  };

  const steps = paymentRequestSteps(t);
  const stepOk = [
    hasVendor && (isAdvanceOrder || (!errors.noBills && Object.keys(errors.vendors).length === 0)),
    (isAdvanceOrder || !errors.noBills) &&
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
  const documentHint = isAdvanceOrder
    ? order?.number || t('paymentRequests.form.noDocumentSelected')
    : selectedBills.length > 0
      ? selectedBills.map((bill) => bill.number).join(', ')
      : t('paymentRequests.form.noDocumentSelected');
  const summary = (
    <PaymentRequestSummary
      isAdvance={isAdvanceOrder}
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
            isAdvanceSource={isAdvanceSource}
            isAdvanceOrder={isAdvanceOrder}
            isAdvanceBill={isAdvanceBill}
            editing={Boolean(editing)}
            vendorId={vendorId}
            initialVendor={initialVendor}
            values={values}
            selectedVendors={chosenVendors}
            bills={bills}
            hasVendor={hasVendor}
            showErrors={showErrors}
            loading={billsQuery.isLoading}
            vendorOptions={vendorOptions}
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
            isAdvanceOrder
              ? t('paymentRequests.form.orderTitle')
              : t('paymentRequests.wizard.amount')
          }
          description={
            isAdvanceOrder
              ? t('paymentRequests.form.orderSubtitle')
              : t('paymentRequests.wizard.amountHint')
          }
          hintTitle={documentHintTitle}
          hint={documentHint}
          summary={summary}
          footer={bar}
        >
          <PaymentRequestAmountFields
            isAdvance={isAdvanceOrder}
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
          <PaymentRequestSupportingDetails
            vendors={payeeVendors}
            isAdvance={isAdvanceOrder}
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
