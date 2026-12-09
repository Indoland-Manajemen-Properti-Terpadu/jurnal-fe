import { Stack, Textarea, TextInput } from '@mantine/core';
import { TagSelect } from '@/components/TagSelect/TagSelect';
import { useTranslation } from '@/i18n';
import type { BillFormValues } from '@/module/purchases/domain/billForm';
import type { BillSource } from '@/module/purchases/domain/purchaseDocuments';
import { useTagOptions } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { useCreatePurchaseTag } from '@/module/purchases/presentation/hooks/usePurchaseMutations';

interface Props {
  source: BillSource;
  values: BillFormValues;
  onChange: <K extends keyof BillFormValues>(key: K, value: BillFormValues[K]) => void;
}

export const BillAdditionalFields = ({ source, values, onChange }: Readonly<Props>) => {
  const { t } = useTranslation('purchases');
  const tags = useTagOptions();
  const createTag = useCreatePurchaseTag();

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
      <TagSelect
        label={t('bills.form.tagsOptional')}
        placeholder={t('bills.form.tagsPlaceholder')}
        emptyText={t('bills.form.noTags')}
        addPlaceholder={t('bills.form.addTagPlaceholder')}
        addLabel={t('bills.form.addTag')}
        options={(tags.data ?? []).map((tag) => ({ value: tag.id, label: tag.name }))}
        value={values.tagIds}
        onChange={(value) => onChange('tagIds', value)}
        onCreate={(name) => createTag.mutateAsync(name).catch(() => null)}
        isLoading={tags.isLoading}
        isCreating={createTag.isPending}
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
