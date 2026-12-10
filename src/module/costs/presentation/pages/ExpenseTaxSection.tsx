import type { Dispatch, SetStateAction } from 'react';
import {
  ActionIcon,
  Alert,
  Button,
  Divider,
  Grid,
  Group,
  Input,
  Loader,
  Paper,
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
import type { ExpenseDraftInput, ExpenseDraftPreview } from '@/module/costs/domain/expense';
import { formatExpenseAmount } from '@/module/costs/presentation/format';
import { routes } from '@/router/routes';
import { Link } from 'react-router-dom';
import ExpenseFormSectionCard from './ExpenseFormSectionCard';

interface ExpenseTaxSectionProps {
  lines: ExpenseDraftInput['lines'];
  accountOptions: Array<{ value: string; label: string }>;
  accountLoading: boolean;
  accountError: boolean;
  hasAccountErrors: boolean;
  withholdingTaxId: string;
  pphTaxOptions: Array<{ value: string; label: string }>;
  taxSettingsLoading: boolean;
  taxSettingsError: boolean;
  taxInvoiceNumber: string;
  taxInvoiceFiles: File[];
  setTaxInvoiceFiles: Dispatch<SetStateAction<File[]>>;
  remainingFileSlots: number;
  preview?: ExpenseDraftPreview;
  previewLoading: boolean;
  previewError: boolean;
  onPreviewRetry: () => void;
  currentLanguage: string;
  onLineChange: (index: number, patch: Partial<ExpenseDraftInput['lines'][number]>) => void;
  onPphChange: (value: string) => void;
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
  withholdingTaxId,
  pphTaxOptions,
  taxSettingsLoading,
  taxSettingsError,
  taxInvoiceNumber,
  taxInvoiceFiles,
  setTaxInvoiceFiles,
  remainingFileSlots,
  preview,
  previewLoading,
  previewError,
  onPreviewRetry,
  currentLanguage,
  onLineChange,
  onPphChange,
  onTaxInvoiceChange,
}: Readonly<ExpenseTaxSectionProps>) {
  const { t } = useTranslation('costs');
  const hasPpn = lines.some((line) => line.ppn);

  return (
    <ExpenseFormSectionCard
      icon={IconCalculator}
      title={t('form.taxTitle')}
      description={t('form.taxHint')}
    >
      <Stack gap="md">
        {accountError && <Alert color="red">{t('form.accountLoadFailed')}</Alert>}
        {!taxSettingsLoading && !taxSettingsError && pphTaxOptions.length === 0 && (
          <Alert color="yellow" title={t('form.pphNotConfiguredTitle')}>
            {t('form.pphNotConfigured')}{' '}
            <Button component={Link} to={routes.settings.taxes} variant="subtle" size="xs" px={0}>
              {t('form.openTaxSettings')}
            </Button>
          </Alert>
        )}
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
            <Select
              label={t('form.pphType')}
              data={[{ value: 'none', label: t('form.pphNone') }, ...pphTaxOptions]}
              value={withholdingTaxId || 'none'}
              disabled={taxSettingsLoading || taxSettingsError}
              rightSection={taxSettingsLoading ? <Loader size="xs" /> : undefined}
              rightSectionPointerEvents="none"
              onChange={(value) => onPphChange(value === 'none' ? '' : value || '')}
            />
          </Grid.Col>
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
        <Paper withBorder radius="md" p="md" bg="gray.0">
          <Stack gap="xs">
            {!previewLoading && (preview?.withholdingAmount ?? 0) > 0 && (
              <SummaryRow
                label={t('detail.pph')}
                value={`-${formatExpenseAmount(preview?.withholdingAmount ?? 0, currentLanguage)}`}
              />
            )}
            <Divider />
            <Group justify="space-between" wrap="nowrap">
              <Text size="sm" fw={700}>
                {t('detail.amountPaidToVendor')}
              </Text>
              <Group gap="xs" wrap="nowrap">
                {previewLoading && <Loader size="xs" />}
                <Text size="sm" fw={700}>
                  {previewLoading
                    ? '—'
                    : formatExpenseAmount(preview?.finalAmount ?? 0, currentLanguage)}
                </Text>
              </Group>
            </Group>
          </Stack>
        </Paper>
      </Stack>
    </ExpenseFormSectionCard>
  );
}

function SummaryRow({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <Group justify="space-between" wrap="nowrap">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text size="sm">{value}</Text>
    </Group>
  );
}
