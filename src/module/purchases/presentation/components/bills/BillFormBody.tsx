import { useEffect, useRef, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { billNewDataStepReady, billNewFilesMissing } from '@/module/purchases/domain/billVerify';
import { IconCheckbox, IconFileInvoice } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  billToForm,
  emptyBillForm,
  hasBillErrors,
  readVariances,
  toBillInput,
  toBillUpdate,
  validateBillForm,
  type BillFormValues,
} from '@/module/purchases/domain/billForm';
import {
  advanceBillSource,
  dueDateFor,
  type BillQuantities,
  type BillSourceDoc,
  type PickedSource,
} from '@/module/purchases/domain/billSources';
import { todayIso } from '@/module/purchases/presentation/components/shared/format';
import type {
  BillSource,
  BillVariance,
  PurchaseBill,
} from '@/module/purchases/domain/purchaseDocuments';
import { toPurchaseError } from '@/module/purchases/infrastructure/purchaseErrors';
import type { BillFiles } from '@/module/purchases/presentation/components/bills/BillFileFields';
import { BillDataStep } from '@/module/purchases/presentation/components/bills/BillDataStep';
import { BillItemsStep } from '@/module/purchases/presentation/components/bills/BillItemsStep';
import { BillDraftHeaderForm } from '@/module/purchases/presentation/components/bills/BillDraftHeaderForm';
import { BillVarianceDialog } from '@/module/purchases/presentation/components/bills/BillVarianceDialog';
import { effectiveVendor } from '@/module/purchases/presentation/components/bills/BillSourcePicker';
import { BillSourceStep } from '@/module/purchases/presentation/components/bills/BillSourceStep';
import { useBillPricing } from '@/module/purchases/presentation/components/bills/useBillPricing';
import { useBillPriceChange } from '@/module/purchases/presentation/components/bills/useBillPriceChange';
import { BillPriceChangeDialogContainer } from '@/module/purchases/presentation/components/bills/BillPriceChangeDialogContainer';
import { StateFrame } from '@/module/purchases/presentation/components/requests/StateFrame';
import { BillWizardSteps } from '@/module/purchases/presentation/components/bills/BillWizardSteps';
import { useUpdateBill } from '@/module/purchases/presentation/components/bills/useUpdateBill';
import { FormFrame } from '@/module/purchases/presentation/components/shared/FormFrame';
import { WizardActionBar } from '@/module/purchases/presentation/components/shared/wizard/WizardActionBar';
import {
  useCreateBill,
  useUploadBillFiles,
  useVerifyBill,
} from '@/module/purchases/presentation/hooks/usePurchaseMutations';
import { useBillSources } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { routes } from '@/router/routes';

const detailOf = (id: string) => routes.purchases.billDetail.replace(':id', id);
export interface BillFormBodyProps {
  existing?: PurchaseBill;
  initialSource: BillSource;
  /** Documents to pick when the page opens (from an order or a receipt). */
  preselect: { receipt?: string; order?: string; advance?: boolean };
}

export const BillFormBody = ({
  existing,
  initialSource,
  preselect,
}: Readonly<BillFormBodyProps>) => {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const [source, setSource] = useState<BillSource>(existing?.source ?? initialSource);
  const [picked, setPicked] = useState<BillSourceDoc[]>([]);
  const [quantities, setQuantities] = useState<BillQuantities>({});
  const [pickVendor, setPickVendor] = useState('');
  const [values, setValues] = useState<BillFormValues>(() =>
    existing ? billToForm(existing) : emptyBillForm(todayIso())
  );
  const [showErrors, setShowErrors] = useState(false);
  const [requireVendorTotal, setRequireVendorTotal] = useState(false);
  const [step, setStep] = useState(0);
  const [variances, setVariances] = useState<BillVariance[] | null>(null);
  // A refused verification that lists differences is answered here, with a question, not a message.
  const uploadFiles = useUploadBillFiles();
  const [files, setFiles] = useState<BillFiles>({ invoice: [], tax: [] });
  const filesRef = useRef(files);
  filesRef.current = files;
  // "Save and verify" saves a draft first: the service checks the files when it verifies, and they
  // can only go to a bill that exists. Verifying comes after the files are sent.
  const verifyAfterRef = useRef(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const isVarianceRefusal = (error: unknown) =>
    readVariances(toPurchaseError(error).details).length > 0;
  const verify = useVerifyBill(isVarianceRefusal);
  const verifySaved = async (id: string, acknowledgeVariance: boolean) => {
    try {
      await verify.mutateAsync({ id, acknowledgeVariance });
    } catch (error) {
      const found = readVariances(toPurchaseError(error).details);
      if (found.length > 0) {
        setSavedId(id);
        setVariances(found);
        return;
      }
    }
    navigate(detailOf(id));
  };
  const create = useCreateBill(async (doc) => {
    const { invoice, tax } = filesRef.current;
    if (invoice.length > 0 || tax.length > 0) {
      // A refused upload leaves the saved bill as a draft; do not attempt verification with missing files.
      try {
        await uploadFiles.mutateAsync({ id: doc.id, files: { invoice, tax } });
      } catch {
        navigate(detailOf(doc.id));
        return;
      }
    }
    if (verifyAfterRef.current) await verifySaved(doc.id, false);
    else navigate(detailOf(doc.id));
  });
  const update = useUpdateBill(async (doc) => {
    const selected = filesRef.current;
    if (selected.invoice.length || selected.tax.length) {
      const uploaded = await uploadFiles.mutateAsync({ id: doc.id, files: selected }).then(
        () => true,
        () => false
      );
      if (!uploaded) return;
    }
    navigate(detailOf(doc.id));
  });
  const pending = create.isPending || update.isPending || verify.isPending || uploadFiles.isPending;

  const pickable: PickedSource | null = source === 'MANUAL' ? null : source;
  const sources = useBillSources(
    existing ? null : pickable,
    undefined,
    pickable === 'ORDER' ? preselect.order : undefined
  );
  const shownVendorName = sources.data?.find(
    (doc) => doc.vendor.id === effectiveVendor(sources.data ?? [], picked, pickVendor)
  )?.vendor.name;

  // A document the page was opened for starts picked, once the ready ones are known.
  const wanted =
    source === 'RECEIPT' ? preselect.receipt : source === 'ORDER' ? preselect.order : undefined;
  useEffect(() => {
    if (!wanted || picked.length > 0 || !sources.data) return;
    const found = sources.data.find(
      (doc) => doc.id === wanted || doc.orderId === wanted || (source === 'ORDER' && doc.selected)
    );
    if (found) {
      setPicked([source === 'ORDER' && found.hasAdvance ? advanceBillSource(found) : found]);
    }
    // Only the first load of the ready documents preselects; later picks are the person's own.
  }, [wanted, sources.data]);

  const errors = validateBillForm(values, source, {
    subtotal: existing?.subtotal,
    headerOnly: Boolean(existing),
  });
  if (requireVendorTotal && values.vendorInvoiceTotal === '') {
    errors.fields.vendorInvoiceTotal = 'invoiceTotalRequired';
  }
  const pricing = useBillPricing(source, values, picked, quantities, !create.isPending);
  const { estimate, preview, hasQuantity } = pricing;
  const priceChange = useBillPriceChange(source, values, picked, pricing);
  const saveBlocked = !existing && !priceChange.gate.canSave;
  const pickError = !existing && source !== 'MANUAL' && picked.length === 0;
  const quantityError = !existing && source !== 'MANUAL' && picked.length > 0 && !hasQuantity;
  const set = <K extends keyof BillFormValues>(key: K, value: BillFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const changeSource = (next: BillSource) => {
    setSource(next);
    setValues((current) => ({ ...current, vendorInvoiceTotal: '' }));
    setPicked([]);
    setQuantities({});
    setPickVendor('');
    setShowErrors(false);
    setRequireVendorTotal(false);
  };

  const hasHeaderErrors = Object.keys(errors.fields).some(
    (key) => key !== 'vendorId' && key !== 'lines'
  );
  const save = (post: boolean) => {
    if (!existing && !priceChange.gate.canSave) return;
    setRequireVendorTotal(post);
    const missingVendorTotal = post && values.vendorInvoiceTotal === '';
    if (
      hasBillErrors(
        validateBillForm(values, source, {
          subtotal: existing?.subtotal,
          headerOnly: Boolean(existing),
        })
      ) ||
      missingVendorTotal ||
      pickError ||
      quantityError
    ) {
      setShowErrors(true);
      if (!existing) {
        setStep(pickError || errors.fields.vendorId ? 0 : hasHeaderErrors ? 1 : 2);
      }
      return;
    }
    if (
      !existing &&
      post &&
      billNewFilesMissing(
        files.invoice.length,
        files.tax.length,
        preview?.taxAmount ?? estimate.tax
      )
    ) {
      notifications.show({ color: 'orange', message: t('bills.form.file.verifyRequired') });
      setStep(1);
      return;
    }
    if (existing) {
      update.mutate({ id: existing.id, input: toBillUpdate(values, existing.source) });
      return;
    }
    verifyAfterRef.current = post;
    create.mutate(toBillInput(source, values, picked, false, quantities));
  };

  const calculatedDueDate =
    pricing.preview?.dueDate ??
    (picked[0] ? dueDateFor(picked[0], values.date) || undefined : undefined);

  const stepOk = [
    source === 'MANUAL' ? Boolean(values.vendorId) : !pickError,
    billNewDataStepReady(
      values.vendorInvoiceNumber,
      values.date,
      hasHeaderErrors,
      files.invoice.length,
      files.tax.length,
      preview?.taxAmount ?? estimate.tax
    ),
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
  const cancel = () => navigate(existing ? detailOf(existing.id) : routes.purchases.bills);
  const bar = (isLast: boolean) => (
    <WizardActionBar
      isFirst={step === 0}
      isLast={isLast}
      busy={pending}
      onCancel={cancel}
      onBack={() => setStep(step - 1)}
      onNext={next}
      nextDisabled={!stepOk[step]}
      secondary={
        isLast
          ? {
              label: t('common.saveDraft'),
              loading: pending,
              disabled: saveBlocked,
              onClick: () => save(false),
            }
          : undefined
      }
      finish={{
        label: t('bills.form.saveVerify'),
        icon: <IconCheckbox size={16} />,
        loading: pending,
        disabled: saveBlocked,
        onClick: () => save(true),
      }}
    />
  );

  const dialog = (
    <BillVarianceDialog
      variances={variances}
      loading={verify.isPending}
      onClose={() => {
        // The bill is saved as a draft already; closing the question leaves it there.
        setVariances(null);
        if (savedId) navigate(detailOf(savedId));
      }}
      onConfirm={() => {
        if (!savedId) return;
        setVariances(null);
        verifySaved(savedId, true).catch(() => undefined);
      }}
    />
  );

  if (!existing && preselect.receipt) {
    if (sources.isLoading) return <StateFrame kind="loading" />;
    if (sources.isError) {
      return <StateFrame kind="error" onRetry={() => sources.refetch()} />;
    }
    if (!sources.data?.some((doc) => doc.id === preselect.receipt)) {
      return (
        <StateFrame
          kind="blocked"
          title={t('bills.form.sourceUnavailableTitle')}
          description={t('bills.form.sourceUnavailableDescription')}
          backTo={routes.purchases.receipts}
        />
      );
    }
  }

  if (existing) {
    return (
      <BillDraftHeaderForm
        existing={existing}
        values={values}
        errors={errors}
        showErrors={showErrors}
        pending={pending}
        files={files}
        onFilesChange={setFiles}
        onChange={set}
        onCancel={cancel}
        onSave={() => save(false)}
      />
    );
  }

  return (
    <FormFrame
      icon={IconFileInvoice}
      title={t('bills.wizard.title')}
      description={t(`bills.form.subtitleCreateBySource.${source}`)}
      backTo={routes.purchases.bills}
      backLabel={t('bills.detail.backToList')}
    >
      <BillWizardSteps active={step} source={source} onStepClick={setStep} />

      {step === 0 && (
        <BillSourceStep
          source={source}
          picked={picked}
          pickVendor={pickVendor}
          values={values}
          errors={errors}
          showErrors={showErrors}
          pickError={pickError}
          footer={bar(false)}
          onSource={changeSource}
          onPickVendor={setPickVendor}
          onPicked={setPicked}
          onField={set}
          shownVendorName={shownVendorName}
          order={preselect.order}
          advanceOnly={preselect.advance}
        />
      )}

      {step === 1 && (
        <BillDataStep
          vendorName={picked[0]?.vendor.name ?? (values.vendorName || undefined)}
          documents={picked.map((doc) => doc.number).join(', ') || undefined}
          footer={bar(false)}
          header={{
            source,
            hasItemTaxes:
              source !== 'MANUAL' &&
              picked.some((doc) =>
                [...doc.lines, ...doc.orderLines].some((line) => line.hasItemTaxes)
              ),
            values,
            errors,
            showErrors,
            calculatedDueDate,
            onChange: set,
          }}
          attachments={{
            files,
            onChange: setFiles,
            taxRequired: (preview?.taxAmount ?? estimate.tax) > 0,
            requiredForNext: true,
          }}
        />
      )}

      {step === 2 && (
        <BillItemsStep
          source={source}
          picked={picked}
          values={values}
          errors={errors}
          showErrors={showErrors}
          quantityError={quantityError}
          estimate={estimate}
          preview={preview}
          pricing={pricing}
          priceChange={priceChange}
          footer={bar(true)}
          onQuantity={(key, quantity) =>
            setQuantities((current) => ({ ...current, [key]: quantity }))
          }
          onLinesChange={(lines) => set('lines', lines)}
        />
      )}
      <BillPriceChangeDialogContainer
        values={values}
        picked={picked}
        quantities={quantities}
        priceChange={priceChange}
        preview={preview}
      />
      {dialog}
    </FormFrame>
  );
};
