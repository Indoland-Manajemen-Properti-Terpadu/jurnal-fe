import { useRef, useState } from 'react';
import {
  Alert,
  ActionIcon,
  Button,
  Group,
  Modal,
  Pagination,
  Paper,
  ScrollArea,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { Dropzone, type FileRejection } from '@mantine/dropzone';
import { IconDownload, IconFileSpreadsheet, IconTrash, IconUpload } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { useTranslation } from '@/i18n';
import type {
  SettingsImportKind,
  SettingsImportPreview,
} from '@/module/settings/infrastructure/settingsImportApi';
import { settingsImportError, useSettingsImport } from '../hooks/useSettingsImport';
import styles from './SettingsImportModal.module.css';

const PAGE_SIZE = 10;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const PAYMENT_TERM_COLUMNS = [
  ['paymentTermName', /nama.*termin|term.*name/i],
  ['appliesTo', /berlaku|applies.?to/i],
  [
    'advancePayment',
    /pembayaran di muka|advanceType|down.?payment|di muka(?!.*%)|uang muka(?!.*%)/i,
  ],
  ['dueDays', /tenggat|due.?days/i],
] as const;

type PreviewColumn = SettingsImportPreview['columns'][number];

function formatPreviewValue(
  kind: SettingsImportKind,
  column: PreviewColumn,
  value: string | number | boolean | null
) {
  if (kind !== 'paymentTerms') {
    return value == null ? '—' : String(value);
  }

  const field = `${column.key} ${column.title}`.toLowerCase();
  const text = value == null ? '' : String(value);
  if (/berlaku|applies.?to/.test(field) && (!text || /^[-—]$/.test(text.trim()))) {
    return '';
  }
  if (
    /advance|di muka|uang muka/.test(field) &&
    (!text || /^(tidak ada|none|[-—])$/i.test(text.trim()))
  ) {
    return '';
  }
  if (/due|tenggat/.test(field) && (!text || /^tanpa tenggat(?:\b|$)/i.test(text.trim()))) {
    return '—';
  }
  return text;
}

type Props = {
  kind: SettingsImportKind;
  opened: boolean;
  onClose: () => void;
};

export function SettingsImportModal({ kind, opened, onClose }: Readonly<Props>) {
  const { t, currentLanguage } = useTranslation('settings');
  const { download, preview, commit, canCreate } = useSettingsImport(kind);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<SettingsImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyInvalid, setOnlyInvalid] = useState(false);
  const [page, setPage] = useState(1);
  const requestId = useRef(0);

  const resetPreview = () => {
    requestId.current += 1;
    setResult(null);
    setError(null);
    setOnlyInvalid(false);
    setPage(1);
    preview.reset();
    commit.reset();
  };

  const close = (force = false) => {
    if (commit.isPending && !force) return;
    resetPreview();
    setFile(null);
    onClose();
  };

  const selectFile = (next: File | null) => {
    resetPreview();
    setFile(next);
    if (next && !/\.(xlsx|csv)$/i.test(next.name)) {
      setError(t('importSettings.invalidType'));
    } else if (next && next.size > MAX_FILE_SIZE) {
      setError(t('importSettings.tooLarge'));
    } else if (next && canCreate) {
      showPreview(next);
    }
  };

  const showPreview = async (selectedFile: File) => {
    requestId.current += 1;
    const id = requestId.current;
    setError(null);
    try {
      const data = await preview.mutateAsync(selectedFile);
      if (id === requestId.current) {
        setResult(data);
        setOnlyInvalid(false);
      }
    } catch (cause) {
      if (id === requestId.current) {
        setError(settingsImportError(cause, t('importSettings.previewFailed'), currentLanguage));
      }
    }
  };

  const save = async () => {
    if (!file || !result?.canImport || !result.previewToken || !canCreate) return;
    setError(null);
    try {
      const saved = await commit.mutateAsync({ file, token: result.previewToken });
      notifications.show({
        color: 'teal',
        message: t('importSettings.saved', { count: saved.imported }),
      });
      close(true);
    } catch (cause) {
      setError(settingsImportError(cause, t('importSettings.saveFailed'), currentLanguage));
      setResult(null);
    }
  };

  const visibleRows = (result?.rows ?? []).filter((row) => !onlyInvalid || row.errors.length > 0);
  const totalPages = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
  const rows = visibleRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const columns =
    kind === 'paymentTerms'
      ? PAYMENT_TERM_COLUMNS.flatMap(([label, matcher]) => {
          const column = result?.columns.find(({ key, title }) => matcher.test(`${key} ${title}`));
          return column ? [{ ...column, title: t(`importSettings.previewColumns.${label}`) }] : [];
        })
      : (result?.columns ?? []);
  const previewTableClass =
    kind === 'paymentTerms'
      ? `${styles.previewTable} ${styles.previewTablePaymentTerms}`
      : styles.previewTable;

  return (
    <Modal
      opened={opened}
      onClose={() => close()}
      title={
        <Group gap="md" wrap="nowrap">
          <span className={styles.titleIcon}>
            <IconUpload size={20} />
          </span>
          <div>
            <Text fw={700}>{t(`importSettings.title.${kind}`)}</Text>
            <Text size="sm" c="dimmed">
              {t('importSettings.subtitle')}
            </Text>
          </div>
        </Group>
      }
      size="min(1100px, calc(100vw - 32px))"
      centered
      styles={{
        content: { padding: 0 },
        header: { width: '100%', margin: 0, padding: '20px 24px' },
        body: { width: '100%', margin: 0, padding: 0 },
      }}
      classNames={{
        content: styles.content,
        header: styles.header,
        body: styles.body,
        title: styles.title,
      }}
    >
      <div className={styles.main}>
        <Stack gap="lg">
          <Paper withBorder p="md" radius="md" className={styles.template}>
            <Group justify="space-between" gap="sm">
              <div>
                <Text fw={700} size="sm">
                  {t('importSettings.templateHeading')}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('importSettings.templateHint')}
                </Text>
              </div>
              <Button
                variant="default"
                leftSection={<IconDownload size={16} />}
                loading={download.isPending}
                onClick={async () => {
                  try {
                    await download.mutateAsync();
                  } catch (cause) {
                    setError(
                      settingsImportError(
                        cause,
                        t('importSettings.downloadFailed'),
                        currentLanguage
                      )
                    );
                  }
                }}
              >
                {t('importSettings.download')}
              </Button>
            </Group>
          </Paper>

          {canCreate && (
            <>
              <Stack gap={4}>
                <Text size="sm" fw={600}>
                  {t('importSettings.file')} <span className={styles.required}>*</span>
                </Text>
                {file && (
                  <Paper withBorder p="sm" radius="md">
                    <Group justify="space-between" wrap="nowrap">
                      <Group gap="sm" wrap="nowrap">
                        <span className={styles.titleIcon}>
                          <IconFileSpreadsheet size={20} />
                        </span>
                        <div>
                          <Text size="sm" fw={700}>
                            {file.name}
                          </Text>
                          <Text size="xs" c="dimmed">
                            {t('importSettings.fileDetails', {
                              format: file.name.toLowerCase().endsWith('.csv') ? 'CSV' : 'XLSX',
                              count: result?.totalRows ?? 0,
                            })}
                          </Text>
                        </div>
                      </Group>
                      <ActionIcon
                        color="red"
                        variant="subtle"
                        aria-label={t('importSettings.removeFile')}
                        onClick={() => selectFile(null)}
                        disabled={commit.isPending}
                      >
                        <IconTrash size={18} />
                      </ActionIcon>
                    </Group>
                  </Paper>
                )}
                <Dropzone
                  className={file ? styles.replaceDropzone : styles.dropzone}
                  accept={[
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    'text/csv',
                  ]}
                  maxSize={MAX_FILE_SIZE}
                  multiple={false}
                  onDrop={(files) => selectFile(files[0] ?? null)}
                  onReject={(rejections: FileRejection[]) => {
                    resetPreview();
                    setFile(null);
                    setError(
                      rejections[0]?.errors.some((item) => item.code === 'file-too-large')
                        ? t('importSettings.tooLarge')
                        : t('importSettings.invalidType')
                    );
                  }}
                  disabled={commit.isPending}
                >
                  <Stack align="center" gap={4} py={file ? 0 : 'md'}>
                    {!file && <IconUpload size={24} color="var(--mantine-color-dark-5)" />}
                    <Text size="sm" fw={600}>
                      {file ? t('importSettings.replaceFile') : t('importSettings.dropHint')}
                    </Text>
                    {!file && (
                      <Text size="xs" c="dimmed">
                        {t('importSettings.fileHint')}
                      </Text>
                    )}
                  </Stack>
                </Dropzone>
                {preview.isPending && (
                  <Text size="xs" c="dimmed">
                    {t('importSettings.previewing')}
                  </Text>
                )}
              </Stack>
            </>
          )}

          {error && <Alert color="red">{error}</Alert>}
          {result && (
            <Stack gap="sm" className={styles.previewSection}>
              <Group justify="space-between" align="center" className={styles.previewControls}>
                <Text size="sm" fw={600} c={result.canImport ? 'teal' : 'red'}>
                  {result.invalidRows > 0
                    ? t('importSettings.invalidSummary', {
                        invalid: result.invalidRows,
                        total: result.totalRows,
                      })
                    : t('importSettings.summary', {
                        total: result.totalRows,
                        valid: result.validRows,
                        invalid: result.invalidRows,
                      })}
                </Text>
                <Group gap={0} className={styles.previewTabs}>
                  <Button
                    size="xs"
                    variant="subtle"
                    className={onlyInvalid ? styles.previewTabActive : styles.previewTab}
                    onClick={() => {
                      setOnlyInvalid(true);
                      setPage(1);
                    }}
                  >
                    {t('importSettings.needsFix', { count: result.invalidRows })}
                  </Button>
                  <Button
                    size="xs"
                    variant="subtle"
                    className={!onlyInvalid ? styles.previewTabActive : styles.previewTab}
                    onClick={() => {
                      setOnlyInvalid(false);
                      setPage(1);
                    }}
                  >
                    {t('importSettings.allRows', { count: result.totalRows })}
                  </Button>
                </Group>
              </Group>
              <ScrollArea>
                <Table
                  className={previewTableClass}
                  withTableBorder
                  withColumnBorders
                  miw={680}
                  fz="sm"
                >
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>{t('importSettings.row')}</Table.Th>
                      {columns.map((column) => (
                        <Table.Th key={column.key}>{column.title}</Table.Th>
                      ))}
                      <Table.Th>{t('importSettings.checkResult')}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {rows.map((row) => (
                      <Table.Tr key={row.rowNumber}>
                        <Table.Td>{row.rowNumber}</Table.Td>
                        {columns.map((column) => (
                          <Table.Td key={column.key}>
                            {formatPreviewValue(kind, column, row.values[column.key] ?? null)}
                          </Table.Td>
                        ))}
                        <Table.Td>
                          {row.errors.length
                            ? row.errors.map((issue, index) => (
                                <Text key={`${issue.field}-${index}`} size="xs" c="red">
                                  {issue.message}
                                </Text>
                              ))
                            : '—'}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </ScrollArea>
              {totalPages > 1 && <Pagination value={page} onChange={setPage} total={totalPages} />}
            </Stack>
          )}
        </Stack>
      </div>
      <div className={styles.footer}>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => close()}>
            {t('common.cancel')}
          </Button>
          {canCreate && (
            <Button
              loading={commit.isPending}
              disabled={!result?.canImport || !result.previewToken}
              onClick={save}
            >
              {result
                ? t(`importSettings.saveCount.${kind}`, { count: result.totalRows })
                : t(`importSettings.save.${kind}`)}
            </Button>
          )}
        </Group>
      </div>
    </Modal>
  );
}
