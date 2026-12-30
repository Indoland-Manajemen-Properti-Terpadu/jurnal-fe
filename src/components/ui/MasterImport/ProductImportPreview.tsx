import { Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { MasterImportPreview, MasterImportRow } from '@/lib/http/masterImport';
import { formatMoneyAt } from '@/utils/formatMoney';
import { MasterImportRowsPreview } from './MasterImportRowsPreview';
import type { MasterImportSummaryColumn } from './MasterImportPreviewTable';

/** Room for each column; the table scrolls sideways past the width of the dialog. */
const COLUMN_WIDTH = 160;

/** File fields already shown by the leading columns. */
const SUMMED_UP = new Set([
  'name',
  'sku',
  'productCategory',
  'salesPrice',
  'purchasePrice',
  'isTracked',
]);

const valueText = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
};

/** What identifies a product comes first, then the rest of the file. */
export function ProductImportPreview({ preview }: Readonly<{ preview: MasterImportPreview }>) {
  const { t } = useTranslation('common');
  // a refused price stays as written in the file, so the user can find and fix it
  const priceText = (row: MasterImportRow, key: string): string => {
    const value = row.values[key];
    const refused = row.errors.some((error) => error.field === key);
    if (refused || value === null || value === undefined || value === '') return valueText(value);
    const amount = Number(value);
    return Number.isFinite(amount)
      ? formatMoneyAt(amount, Number(preview.precision))
      : valueText(value);
  };
  const columns: MasterImportSummaryColumn[] = [
    {
      key: 'product',
      title: t('masterImport.productColumn'),
      render: (values) => (
        <>
          <Text size="sm" fw={700}>
            {valueText(values.name)}
          </Text>
          <Text size="xs" c="dimmed">
            {values.sku ? valueText(values.sku) : t('masterImport.autoSku')}
          </Text>
        </>
      ),
    },
    {
      key: 'productCategory',
      title: t('masterImport.categoryColumn'),
      render: (values) => valueText(values.productCategory),
    },
    {
      key: 'salesPrice',
      title: t('masterImport.salesPriceColumn'),
      render: (_, row) => priceText(row, 'salesPrice'),
    },
    {
      key: 'purchasePrice',
      title: t('masterImport.purchasePriceColumn'),
      render: (_, row) => priceText(row, 'purchasePrice'),
    },
    {
      key: 'isTracked',
      title: t('masterImport.stockColumn'),
      render: (values) =>
        values.isTracked === true || values.isTracked === 'Ya'
          ? t('masterImport.trackedStock')
          : t('masterImport.untrackedStock'),
    },
  ];

  const rest: MasterImportSummaryColumn[] = preview.columns
    .filter(({ key }) => !SUMMED_UP.has(key))
    .map(({ key, title }) => ({ key, title, render: (values) => valueText(values[key]) }));
  const shown = [...columns, ...rest];

  return (
    <MasterImportRowsPreview
      preview={preview}
      summaryColumns={shown}
      scrollWidth={shown.length * COLUMN_WIDTH}
    />
  );
}

export default ProductImportPreview;
