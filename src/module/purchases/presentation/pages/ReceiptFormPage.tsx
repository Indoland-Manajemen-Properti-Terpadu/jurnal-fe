import { useState } from 'react';
import { Anchor, Button, Grid, Select, Stack, Text, TextInput, Textarea } from '@mantine/core';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import {
  IconClipboardText,
  IconListDetails,
  IconPackageImport,
  IconPaperclip,
  IconSum,
} from '@tabler/icons-react';
import { OpnameBlockAlert } from '@/module/purchases/presentation/components/receipts/OpnameBlockAlert';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { PURCHASE_MENU } from '@/module/purchases/domain/purchaseAccess';
import type { PurchaseOrder } from '@/module/purchases/domain/purchaseDocuments';
import {
  canReceive,
  emptyReceiptForm,
  needsWarehouse,
  hasReceiptErrors,
  receiptLines,
  receiveAllRemaining,
  toReceiptInput,
  validateReceipt,
  type ReceiptFormValues,
} from '@/module/purchases/domain/receiptForm';
import { ReceiptImpactHint } from '@/module/purchases/presentation/components/receipts/ReceiptImpactHint';
import { ReceiptFilesField } from '@/module/purchases/presentation/components/receipts/ReceiptFilesField';
import { ReceiptLinesEditor } from '@/module/purchases/presentation/components/receipts/ReceiptLinesEditor';
import { ReceiptKindSelect } from '@/module/purchases/presentation/components/receipts/ReceiptKindSelect';
import { ReceiptSaveError } from '@/module/purchases/presentation/components/receipts/ReceiptSaveError';
import { DateField } from '@/module/purchases/presentation/components/requests/DateField';
import { StateFrame } from '@/module/purchases/presentation/components/requests/StateFrame';
import { FormActions } from '@/module/purchases/presentation/components/shared/FormActions';
import { PageFrame } from '@/module/purchases/presentation/components/shared/PageFrame';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { todayIso } from '@/module/purchases/presentation/components/shared/format';
import { usePurchaseAccess } from '@/module/purchases/presentation/hooks/usePurchaseAccess';
import { useCreateReceipt } from '@/module/purchases/presentation/hooks/usePurchaseMutations';
import {
  useOrder,
  useWarehouseOptions,
} from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { useBlockedWarehouses } from '@/module/inventory';
import { routes } from '@/router/routes';
import { toPurchaseError } from '@/module/purchases/infrastructure/purchaseErrors';
import type { ApiError } from '@/lib/http/apiError';

const orderDetail = (id: string) => routes.purchases.orderDetail.replace(':id', id);
const receiptDetail = (id: string) => routes.purchases.receiptDetail.replace(':id', id);

const ReceiptFormBody = ({ order }: Readonly<{ order: PurchaseOrder }>) => {
  const { t } = useTranslation('purchases');
  const navigate = useNavigate();
  const kinds = [...new Set(receiptLines(order).map((line) => line.kind))];
  const [kind, setKind] = useState<'GOODS' | 'SERVICE'>(
    kinds.includes('GOODS') ? 'GOODS' : 'SERVICE'
  );
  const service = kind === 'SERVICE';
  const lines = receiptLines(order, kind);
  const warehouses = useWarehouseOptions();
  const blockedWarehouses = useBlockedWarehouses();
  const { t: tf } = useTranslation('stockTake');
  const activeWarehouses = warehouses.data ?? [];
  const [values, setValues] = useState<ReceiptFormValues>(() =>
    emptyReceiptForm(order, todayIso())
  );
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const create = useCreateReceipt((doc) => navigate(receiptDetail(doc.id)));

  const warehouseValue = blockedWarehouses.has(values.warehouseId) ? '' : values.warehouseId;
  const effective = { ...values, warehouseId: warehouseValue };
  const errors = validateReceipt(effective, order, lines, activeWarehouses.length);
  const askWarehouse = needsWarehouse(order, lines, effective, activeWarehouses.length);
  const patch = (next: Partial<ReceiptFormValues>) => {
    setServerError(null);
    setValues((current) => ({ ...current, ...next }));
  };
  const receivedLines = lines.filter((line) => (values.quantities[line.itemId] ?? 0) > 0).length;

  const submit = () => {
    if (hasReceiptErrors(errors)) {
      setShowErrors(true);
      return;
    }
    setConfirming(true);
  };
  const save = async () => {
    try {
      await create.mutateAsync(toReceiptInput(effective, order.id, lines));
    } catch (error) {
      setConfirming(false);
      setShowErrors(true);
      setServerError(toPurchaseError(error));
    }
  };
  const serverField = (...names: string[]) =>
    serverError?.fieldErrors.find((item) => names.includes(item.field))?.message;

  return (
    <PageFrame
      icon={IconPackageImport}
      title={t(service ? 'receipts.form.titleService' : 'receipts.form.titleCreate')}
      description={t(service ? 'receipts.form.subtitleService' : 'receipts.form.subtitle', {
        number: order.number,
      })}
      backTo={orderDetail(order.id)}
      backLabel={t('common.back')}
    >
      <Grid gutter="lg" align="flex-start">
        <Grid.Col span={{ base: 12, lg: 9 }}>
          <Stack gap="lg">
            <OpnameBlockAlert error={create.error} />
            <ReceiptSaveError error={serverError} />
            <SectionCard
              icon={IconClipboardText}
              title={t('receipts.form.infoTitle')}
              subtitle={t(
                service ? 'receipts.form.infoSubtitleService' : 'receipts.form.infoSubtitle'
              )}
            >
              <Grid gutter="md">
                {kinds.length > 1 && (
                  <Grid.Col span={12}>
                    <ReceiptKindSelect
                      value={kind}
                      onChange={(value) => {
                        setKind(value);
                        setShowErrors(false);
                        setServerError(null);
                      }}
                    />
                  </Grid.Col>
                )}
                <Grid.Col span={12}>
                  <Text size="xs" c="dimmed">
                    {t('receipts.form.fromOrder')}
                  </Text>
                  <Anchor component={Link} to={orderDetail(order.id)} size="sm" fw={600}>
                    {order.number}
                  </Anchor>
                  <Text span size="sm" c="dimmed">
                    {' · '}
                    {order.vendor.name}
                  </Text>
                </Grid.Col>
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <DateField
                    withAsterisk
                    label={t('common.date')}
                    value={values.date}
                    minDate={order.date}
                    onChange={(value) => patch({ date: value })}
                    error={
                      serverField('transactionDate', 'date') ||
                      (showErrors && errors.date
                        ? t(
                            errors.date === 'required'
                              ? 'receipts.form.dateRequired'
                              : 'receipts.form.dateBeforeOrder'
                          )
                        : undefined)
                    }
                  />
                </Grid.Col>
                {!service && (
                  <Grid.Col span={12}>
                    <Select
                      radius="md"
                      searchable
                      clearable={!askWarehouse}
                      withAsterisk={askWarehouse}
                      label={t('receipts.form.warehouse')}
                      description={t('receipts.form.warehouseHint')}
                      placeholder={t('receipts.form.warehousePlaceholder')}
                      nothingFoundMessage={t('receipts.form.noWarehouse')}
                      data={activeWarehouses.map((warehouse) => {
                        const holder = blockedWarehouses.get(warehouse.id);
                        return {
                          value: warehouse.id,
                          label: holder
                            ? `${warehouse.name} (${tf('frozen.warehouse', { number: holder.number })})`
                            : warehouse.name,
                          disabled: holder !== undefined,
                        };
                      })}
                      value={warehouseValue || null}
                      onChange={(value) => patch({ warehouseId: value ?? '' })}
                      error={
                        serverField('warehouse') ||
                        (showErrors && errors.warehouse
                          ? t('receipts.form.warehouseRequired')
                          : undefined)
                      }
                    />
                  </Grid.Col>
                )}
                <Grid.Col span={{ base: 12, sm: 6 }}>
                  <TextInput
                    radius="md"
                    required
                    withAsterisk
                    label={t(
                      service ? 'receipts.form.deliveryNoteService' : 'receipts.form.deliveryNote'
                    )}
                    placeholder={t(
                      service
                        ? 'receipts.form.deliveryNoteServicePlaceholder'
                        : 'receipts.form.deliveryNotePlaceholder'
                    )}
                    value={values.deliveryNote}
                    maxLength={100}
                    onChange={(event) => patch({ deliveryNote: event.currentTarget.value })}
                    error={
                      serverField('deliveryNote') ||
                      (showErrors && errors.deliveryNote
                        ? t(
                            service
                              ? 'receipts.form.deliveryNoteServiceRequired'
                              : 'receipts.form.deliveryNoteRequired'
                          )
                        : undefined)
                    }
                  />
                </Grid.Col>
                <Grid.Col span={12}>
                  <Textarea
                    radius="md"
                    label={t('common.memo')}
                    value={values.memo}
                    minRows={2}
                    autosize
                    maxLength={500}
                    onChange={(event) => patch({ memo: event.currentTarget.value })}
                    error={
                      serverField('memo') ||
                      (showErrors && errors.memoTooLong
                        ? t('receipts.form.memoTooLong')
                        : undefined)
                    }
                  />
                </Grid.Col>
              </Grid>
            </SectionCard>

            {service && (
              <SectionCard
                icon={IconPaperclip}
                title={t('receipts.form.files.sectionTitle')}
                subtitle={t('receipts.form.files.sectionSubtitle')}
              >
                <ReceiptFilesField
                  files={values.files}
                  onChange={(files) => patch({ files })}
                  error={Boolean(serverField('attachments')) || (showErrors && errors.files)}
                />
              </SectionCard>
            )}

            <SectionCard
              icon={IconListDetails}
              title={t(service ? 'receipts.form.linesTitleService' : 'receipts.form.linesTitle')}
              subtitle={t(
                service ? 'receipts.form.linesSubtitleService' : 'receipts.form.linesSubtitle'
              )}
            >
              <ReceiptLinesEditor
                lines={lines}
                quantities={values.quantities}
                rejected={values.rejected}
                rejectionReasons={values.rejectionReasons}
                service={service}
                onReason={(itemId, reason) =>
                  patch({ rejectionReasons: { ...values.rejectionReasons, [itemId]: reason } })
                }
                reasonIds={errors.reasonIds}
                onReject={(itemId, quantity) =>
                  patch({ rejected: { ...values.rejected, [itemId]: quantity } })
                }
                overIds={errors.overIds}
                showErrors={showErrors}
                onChange={(itemId, quantity) =>
                  patch({ quantities: { ...values.quantities, [itemId]: quantity } })
                }
                onReceiveAll={() => setValues(receiveAllRemaining(values, lines))}
              />
              {showErrors && errors.noQuantity && (
                <Text size="sm" c="red" role="alert">
                  {t('receipts.form.noQuantity')}
                </Text>
              )}
            </SectionCard>
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, lg: 3 }} pos="sticky" top={20}>
          <Stack gap="lg">
            <SectionCard icon={IconSum} title={t('receipts.form.summaryTitle')}>
              <Text size="sm">
                {receivedLines > 0
                  ? t('receipts.form.summaryLines', { count: receivedLines })
                  : t('receipts.form.summaryNone')}
              </Text>
              <ReceiptImpactHint service={service} />
              <FormActions
                loading={create.isPending}
                submitLabel={t('receipts.form.submit')}
                onSubmit={submit}
                onCancel={() => navigate(orderDetail(order.id))}
              />
            </SectionCard>
          </Stack>
        </Grid.Col>
      </Grid>
      <ModalFrame
        opened={confirming}
        onClose={create.isPending ? () => undefined : () => setConfirming(false)}
        title={t('receipts.form.confirmTitle')}
        footer={
          <>
            <Button
              variant="default"
              disabled={create.isPending}
              onClick={() => setConfirming(false)}
            >
              {t('common.back')}
            </Button>
            <Button loading={create.isPending} onClick={save}>
              {t('receipts.form.submit')}
            </Button>
          </>
        }
      >
        <Text size="sm">
          {t(service ? 'receipts.form.confirmService' : 'receipts.form.confirmGoods')}
        </Text>
      </ModalFrame>
    </PageFrame>
  );
};

export default function ReceiptFormPage() {
  const [params] = useSearchParams();
  const orderId = params.get('order') ?? undefined;
  const { t } = useTranslation('purchases');
  const { can, isLoading: accessLoading } = usePurchaseAccess();
  const order = useOrder(orderId);
  const back = routes.purchases.orders;

  if (accessLoading || (orderId && order.isLoading)) {
    return <StateFrame kind="loading" />;
  }
  if (!can(PURCHASE_MENU.receipts, 'create')) {
    return <StateFrame kind="noAccess" backTo={back} />;
  }
  if (!orderId) {
    return (
      <StateFrame
        kind="blocked"
        title={t('receipts.form.noOrderTitle')}
        description={t('receipts.form.noOrderDescription')}
        backTo={back}
      />
    );
  }
  if (order.isError) {
    return order.error?.kind === 'notFound' ? (
      <StateFrame kind="notFound" backTo={back} />
    ) : (
      <StateFrame
        kind="error"
        backTo={back}
        onRetry={() => {
          order.refetch();
        }}
      />
    );
  }
  if (!order.data) {
    return <StateFrame kind="loading" />;
  }
  if (!canReceive(order.data)) {
    return (
      <StateFrame
        kind="blocked"
        title={t('receipts.form.notReadyTitle')}
        description={t('receipts.form.notReadyDescription')}
        backTo={orderDetail(order.data.id)}
      />
    );
  }
  return <ReceiptFormBody key={order.data.id} order={order.data} />;
}
