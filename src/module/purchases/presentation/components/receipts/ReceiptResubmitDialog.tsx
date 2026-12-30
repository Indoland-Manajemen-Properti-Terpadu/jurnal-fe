import { useState } from 'react';
import { Alert, Button, Group, Stack, Text, TextInput, Textarea } from '@mantine/core';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import type { GoodsReceipt, PurchaseOrder } from '@/module/purchases/domain/purchaseDocuments';
import type { ReceiptResubmitInput } from '@/module/purchases/domain/purchaseInputs';
import { itemName } from '@/module/purchases/domain/receiptForm';
import { toPurchaseError } from '@/module/purchases/infrastructure/purchaseErrors';
import { DateField } from '@/module/purchases/presentation/components/requests/DateField';
import { ReceiptFilesField } from './ReceiptFilesField';

interface Props {
  receipt: GoodsReceipt;
  order?: PurchaseOrder;
  onClose: () => void;
  onSubmit: (input: ReceiptResubmitInput, files: File[]) => Promise<void>;
}

export const ReceiptResubmitDialog = ({ receipt, order, onClose, onSubmit }: Readonly<Props>) => {
  const { t } = useTranslation('purchases');
  const existing = new Map(
    receipt.items.map((item) => [item.purchaseOrderItemId, item.receivedQty])
  );
  const lines = order
    ? order.items
        .filter(
          (item) => !item.billOnly && (item.kind === 'SERVICE' || (!item.kind && order.isService))
        )
        .map((item) => ({ id: item.id, name: itemName(item) }))
    : receipt.items.map((item) => ({
        id: item.purchaseOrderItemId,
        name: item.description || item.product?.name || '-',
      }));
  const [date, setDate] = useState(receipt.date);
  const [number, setNumber] = useState(receipt.deliveryNote);
  const [memo, setMemo] = useState(receipt.memo);
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries(lines.map((line) => [line.id, existing.get(line.id) ?? 0]))
  );
  const [files, setFiles] = useState<File[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = lines
    .filter((line) => (quantities[line.id] ?? 0) > 0)
    .map((line) => ({ purchaseOrderItem: line.id, receivedQty: quantities[line.id] }));
  const valid = Boolean(date && number.trim() && items.length > 0);
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await onSubmit(
        {
          transactionDate: date,
          deliveryNote: number.trim(),
          memo: memo.trim(),
          ...(receipt.warehouse ? { warehouse: receipt.warehouse.id } : {}),
          items,
        },
        files
      );
    } catch (failure) {
      const apiError = toPurchaseError(failure);
      setConfirming(false);
      setError(
        [
          apiError.serverMessage || apiError.validationMessage,
          ...apiError.fieldErrors.map((field) => `${field.field}: ${field.message}`),
        ]
          .filter(Boolean)
          .join('\n') || t('receipts.form.saveFailed')
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalFrame
      opened
      onClose={busy ? () => undefined : onClose}
      title={t(
        confirming ? 'receipts.detail.resubmitConfirmTitle' : 'receipts.detail.resubmitEditTitle'
      )}
      footer={
        <Group justify="flex-end">
          <Button
            variant="default"
            disabled={busy}
            onClick={() => (confirming ? setConfirming(false) : onClose())}
          >
            {t('common.back')}
          </Button>
          <Button
            loading={busy}
            disabled={!valid}
            onClick={() => {
              if (confirming) save();
              else setConfirming(true);
            }}
          >
            {t(confirming ? 'receipts.detail.resubmit' : 'common.next')}
          </Button>
        </Group>
      }
    >
      {confirming ? (
        <Text size="sm">{t('receipts.detail.resubmitConfirm')}</Text>
      ) : (
        <Stack gap="sm">
          {error && (
            <Alert color="red" role="alert" style={{ whiteSpace: 'pre-line' }}>
              {error}
            </Alert>
          )}
          <DateField label={t('common.date')} value={date} onChange={setDate} withAsterisk />
          <TextInput
            label={t('receipts.form.deliveryNoteService')}
            value={number}
            onChange={(event) => setNumber(event.currentTarget.value)}
            withAsterisk
          />
          <Textarea
            label={t('common.memo')}
            value={memo}
            onChange={(event) => setMemo(event.currentTarget.value)}
            maxLength={500}
          />
          {lines.map((line) => (
            <NumberInput
              key={line.id}
              label={line.name}
              value={quantities[line.id] ?? 0}
              min={0}
              allowNegative={false}
              decimalScale={4}
              thousandSeparator="."
              decimalSeparator=","
              onChange={(value) =>
                setQuantities((current) => ({
                  ...current,
                  [line.id]: value === '' ? 0 : Number(value),
                }))
              }
            />
          ))}
          <ReceiptFilesField files={files} onChange={setFiles} required={false} />
        </Stack>
      )}
    </ModalFrame>
  );
};
