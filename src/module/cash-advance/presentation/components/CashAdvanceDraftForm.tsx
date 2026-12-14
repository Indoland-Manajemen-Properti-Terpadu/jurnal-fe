import {
  Button,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { IconPlus } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';

interface CashAdvanceDraftFormProps {
  editing: boolean;
  inModal?: boolean;
  beneficiary: string;
  purpose: string;
  requestedAmount: number | string;
  transactionDate: string;
  dueDate: string;
  contacts: Array<{ value: string; label: string }>;
  saving: boolean;
  onBeneficiaryChange: (value: string | null) => void;
  onPurposeChange: (value: string) => void;
  onAmountChange: (value: string | number) => void;
  onTransactionDateChange: (value: string) => void;
  onDueDateChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onSubmit: () => void;
}

export const CashAdvanceDraftForm = ({
  editing,
  inModal = false,
  beneficiary,
  purpose,
  requestedAmount,
  transactionDate,
  dueDate,
  contacts,
  saving,
  onBeneficiaryChange,
  onPurposeChange,
  onAmountChange,
  onTransactionDateChange,
  onDueDateChange,
  onSearchChange,
  onSubmit,
}: CashAdvanceDraftFormProps) => {
  const { t } = useTranslation('cashAdvance');
  const content = (
    <Stack gap="sm">
      {!inModal && <Text fw={600}>{t(editing ? 'form.editTitle' : 'form.title')}</Text>}
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
        <Select
          searchable
          label={t('form.beneficiary')}
          placeholder={t('form.beneficiaryPlaceholder')}
          data={contacts}
          value={beneficiary || null}
          onChange={onBeneficiaryChange}
          onSearchChange={onSearchChange}
          nothingFoundMessage={t('form.noContacts')}
        />
        <NumberInput
          label={t('form.amount')}
          placeholder={t('form.amountPlaceholder')}
          min={1}
          decimalScale={2}
          value={requestedAmount}
          onChange={onAmountChange}
        />
      </SimpleGrid>
      <TextInput
        label={t('form.purpose')}
        placeholder={t('form.purposePlaceholder')}
        value={purpose}
        onChange={(event) => onPurposeChange(event.currentTarget.value)}
      />
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
        <TextInput
          type="date"
          label={t('form.date')}
          value={transactionDate}
          onChange={(event) => onTransactionDateChange(event.currentTarget.value)}
        />
        <TextInput
          type="date"
          label={t('form.dueDate')}
          value={dueDate}
          onChange={(event) => onDueDateChange(event.currentTarget.value)}
        />
      </SimpleGrid>
      <Button
        leftSection={<IconPlus size={16} />}
        loading={saving}
        disabled={
          !beneficiary ||
          !purpose.trim() ||
          !(Number(requestedAmount) > 0) ||
          dueDate < transactionDate
        }
        onClick={onSubmit}
        fullWidth={inModal}
        w={inModal ? undefined : 'fit-content'}
      >
        {t(editing ? 'form.save' : 'form.create')}
      </Button>
    </Stack>
  );

  return inModal ? (
    content
  ) : (
    <Paper withBorder radius="lg" p="md">
      {content}
    </Paper>
  );
};
