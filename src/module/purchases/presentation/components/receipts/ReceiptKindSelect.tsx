import { Select } from '@mantine/core';
import { useTranslation } from '@/i18n';

type ReceiptKind = 'GOODS' | 'SERVICE';

export const ReceiptKindSelect = ({
  value,
  onChange,
}: Readonly<{ value: ReceiptKind; onChange: (kind: ReceiptKind) => void }>) => {
  const { t } = useTranslation('purchases');
  return (
    <Select
      label={t('receipts.form.receiptKind')}
      data={[
        { value: 'GOODS', label: t('receipts.form.kindGoods') },
        { value: 'SERVICE', label: t('receipts.form.kindService') },
      ]}
      value={value}
      allowDeselect={false}
      onChange={(next) => {
        if (next === 'GOODS' || next === 'SERVICE') onChange(next);
      }}
    />
  );
};
