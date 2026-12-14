import type { Dispatch, SetStateAction } from 'react';
import {
  ActionIcon,
  Alert,
  Button,
  Grid,
  Group,
  Input,
  Loader,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { notifications } from '@mantine/notifications';
import {
  IconCalculator,
  IconCloudUpload,
  IconPaperclip,
  IconRefresh,
  IconX,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { ExpenseDraftInput } from '@/module/costs/domain/expense';
import ExpenseFormSectionCard from './ExpenseFormSectionCard';

interface ExpenseTaxSectionProps {
  lines: ExpenseDraftInput['lines'];
  accountOptions: Array<{ value: string; label: string }>;
  accountLoading: boolean;
  accountError: boolean;
  hasAccountErrors: boolean;
  taxInvoiceNumber: string;
  taxInvoiceFiles: File[];
  setTaxInvoiceFiles: Dispatch<SetStateAction<File[]>>;
  remainingFileSlots: number;
  previewError: boolean;
  onPreviewRetry: () => void;
  onLineChange: (index: number, patch: Partial<ExpenseDraftInput['lines'][number]>) => void;
  onTaxInvoiceChange: (value: string) => void;
}

const TAX_INVOICE_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
};

export default function ExpenseTaxSection({
  lines,
  accountOptions,
  accountLoading,
  accountError,
  hasAccountErrors,
  taxInvoiceNumber,
  taxInvoiceFiles,
  setTaxInvoiceFiles,
  remainingFileSlots,
  previewError,
  onPreviewRetry,
  onLineChange,
  onTaxInvoiceChange,
}: Readonly<ExpenseTaxSectionProps>) {
  const { t } = useTranslation('costs');
  const hasPpn = lines.some((line) => Boolean(line.ppnTax));

  return (
    <ExpenseFormSectionCard
      icon={IconCalculator}
      title={t('form.taxTitle')}
      description={t('form.taxHint')}
    >
      <Stack gap="md">
        {accountError && <Alert color="red">{t('form.accountLoadFailed')}</Alert>}
        <Grid gutter="md" align="end">
          {lines.map((line, index) => (
            <Grid.Col key={index} span={{ base: 12, md: lines.length === 1 ? 4 : 12 }}>
              {lines.length > 1 && (
                <Text size="xs" fw={600} mb={4}>
                  {t('form.expenseLine', { count: index + 1 })}
                </Text>
              )}
              <Select
                label={t('form.expenseAccount')}
                placeholder={t('form.accountPlaceholder')}
                searchable
                data={accountOptions}
                value={line.account || null}
                rightSection={accountLoading ? <Loader size="xs" /> : undefined}
                rightSectionPointerEvents="none"
                disabled={accountLoading || accountError}
                onChange={(account) => onLineChange(index, { account: account ?? '' })}
                error={hasAccountErrors && !line.account ? t('form.required') : undefined}
                required
              />
            </Grid.Col>
          ))}
          <Grid.Col span={{ base: 12, md: lines.length === 1 ? 4 : 6 }}>
            <TextInput
              label={t('detail.taxInvoiceNumber')}
              placeholder={hasPpn ? t('detail.taxInvoicePlaceholder') : t('detail.noPpn')}
              value={taxInvoiceNumber}
              disabled={!hasPpn}
              onChange={(event) => onTaxInvoiceChange(event.currentTarget.value)}
            />
          </Grid.Col>
        </Grid>

        <div>
          <Input.Label mb={6}>{t('form.taxInvoiceFileLabel')}</Input.Label>
          <Dropzone
            accept={TAX_INVOICE_FILE_TYPES}
            maxSize={5 * 1024 * 1024}
            maxFiles={Math.max(1, remainingFileSlots - taxInvoiceFiles.length)}
            disabled={remainingFileSlots <= taxInvoiceFiles.length}
            mih={116}
            p="md"
            style={{
              border: '1px dashed var(--mantine-color-gray-4)',
              borderRadius: 'var(--mantine-radius-sm)',
              backgroundColor: 'var(--mantine-color-gray-0)',
            }}
            onDrop={(acceptedFiles) => {
              const available = Math.max(0, remainingFileSlots - taxInvoiceFiles.length);
              if (acceptedFiles.length > available) {
                notifications.show({ color: 'orange', message: t('form.fileCountExceeded') });
              }
              setTaxInvoiceFiles((currentFiles) =>
                [...currentFiles, ...acceptedFiles].slice(0, available)
              );
            }}
            onReject={(rejectedFiles) => {
              const codes = rejectedFiles.flatMap((rejection) =>
                rejection.errors.map((error) => error.code)
              );
              const message = codes.includes('file-invalid-type')
                ? t('form.taxInvoiceFileTypeUnsupported')
                : codes.includes('file-too-large')
                  ? t('form.fileTooLarge')
                  : t('form.fileCountExceeded');
              notifications.show({ color: 'red', message });
            }}
          >
            <Stack
              align="center"
              justify="center"
              gap={6}
              mih={82}
              style={{ pointerEvents: 'none' }}
            >
              <IconCloudUpload size={22} color="var(--mantine-color-dimmed)" />
              <Text size="sm" fw={600} ta="center">
                {t('form.chooseFiles')}
              </Text>
              <Text size="xs" c="dimmed" ta="center">
                {t('form.taxInvoiceFileTypes')}
              </Text>
            </Stack>
          </Dropzone>
          {taxInvoiceFiles.length > 0 && (
            <Stack gap="xs" mt="sm">
              {taxInvoiceFiles.map((file, index) => (
                <Group
                  key={`${file.name}-${file.lastModified}`}
                  justify="space-between"
                  wrap="nowrap"
                >
                  <Group gap="xs" wrap="nowrap">
                    <IconPaperclip size={16} />
                    <Text size="sm" truncate>
                      {file.name}
                    </Text>
                  </Group>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    aria-label={t('form.removeFile')}
                    onClick={() =>
                      setTaxInvoiceFiles((currentFiles) =>
                        currentFiles.filter((_, i) => i !== index)
                      )
                    }
                  >
                    <IconX size={16} />
                  </ActionIcon>
                </Group>
              ))}
            </Stack>
          )}
        </div>

        {previewError && (
          <Alert color="orange" title={t('form.previewUnavailable')}>
            <Button
              mt="xs"
              size="xs"
              variant="light"
              leftSection={<IconRefresh size={14} />}
              onClick={onPreviewRetry}
            >
              {t('form.previewRetry')}
            </Button>
          </Alert>
        )}
      </Stack>
    </ExpenseFormSectionCard>
  );
}
