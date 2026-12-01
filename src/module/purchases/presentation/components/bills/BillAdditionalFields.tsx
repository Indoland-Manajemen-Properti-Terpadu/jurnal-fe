import { MultiSelect, Stack, Textarea, TextInput } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { BillFormValues } from '@/module/purchases/domain/billForm';
import type { BillSource } from '@/module/purchases/domain/purchaseDocuments';
import { useTagOptions } from '@/module/purchases/presentation/hooks/usePurchaseQueries';

interface Props {
  source: BillSource;
  values: BillFormValues;
  onChange: <K extends keyof BillFormValues>(key: K, value: BillFormValues[K]) => void;
}

export const BillAdditionalFields = ({ source, values, onChange }: Readonly<Props>) => {
  const { t } = useTranslation('purchases');
  const tags = useTagOptions();

  return (
    <Stack gap="md" mt="lg">
      {source === 'MANUAL' && values.withholdingKind !== 'none' && (
        <TextInput
          radius="md"
          label={t('bills.form.withholdingCode')}
          placeholder={t('bills.form.withholdingCodePlaceholder')}
          value={values.withholdingTaxCode}
          onChange={(event) => onChange('withholdingTaxCode', event.currentTarget.value)}
        />
      )}
      <MultiSelect
        searchable
        clearable
        radius="md"
        label={t('bills.form.tagsOptional')}
        placeholder={t('bills.form.tagsPlaceholder')}
        nothingFoundMessage={t('bills.form.noTags')}
        data={(tags.data ?? []).map((tag) => ({ value: tag.id, label: tag.name }))}
        value={values.tagIds}
        onChange={(value) => onChange('tagIds', value)}
      />
      <Textarea
        radius="md"
        autosize
        minRows={2}
        label={t('bills.form.memoOptional')}
        value={values.memo}
        onChange={(event) => onChange('memo', event.currentTarget.value)}
      />
    </Stack>
  );
};
