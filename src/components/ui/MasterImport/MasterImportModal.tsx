import { useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  Pagination,
  Paper,
  Select,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core';
import type { FileRejection } from '@mantine/dropzone';
import { notifications } from '@mantine/notifications';
import { IconAlertCircle, IconDownload, IconUpload } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { describeApiError } from '@/lib/http/apiError';
import type { MasterImportPreview } from '@/lib/http/masterImport';
import { MasterImportFileDropzone } from './MasterImportFileDropzone';
import { MasterImportPreviewTable } from './MasterImportPreviewTable';
import { ProductImportPreview } from './ProductImportPreview';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const PAGE_SIZE = 10;
type RowFilter = 'all' | 'invalid' | 'valid';

interface MasterImportModalProps {
  importTitle: string;
  subtitle?: string;
  warningLabel?: (account: string) => string;
  invoiceCountLabel?: (count: number) => string;
  saveLabel: string;
  opened: boolean;
  canCreate: boolean;
  canRead: boolean;
  onClose: () => void;
  downloadTemplate: () => Promise<void>;
  preview: (file: File) => Promise<MasterImportPreview>;
  commit: (file: File, previewToken: string) => Promise<{ imported: number }>;
}

const isSupportedFile = (file: File) => /\.(xlsx|csv)$/i.test(file.name);

export function MasterImportModal({
  importTitle,
  subtitle,
  warningLabel,
  invoiceCountLabel,
  saveLabel,
  opened,
  canCreate,
  canRead,
  onClose,
  downloadTemplate,
  preview,
  commit,
}: Readonly<MasterImportModalProps>) {
  const { t, currentLanguage } = useTranslation('common');
  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<MasterImportPreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [filter, setFilter] = useState<RowFilter>('all');
  const [page, setPage] = useState(1);
  const previewRequest = useRef(0);

  const handleFileReject = (rejections: FileRejection[]) => {
    previewRequest.current += 1;
    setFile(null);
    setPreviewData(null);
    setPreviewError(null);
    setPreviewing(false);
    setFilter('all');
    setPage(1);
    setFileError(
      rejections.some((rejection) =>
        rejection.errors.some((error) => error.code === 'file-too-large')
      )
        ? t('masterImport.fileTooLarge')
        : t('masterImport.unsupportedFile')
    );
  };

  const reset = () => {
    previewRequest.current += 1;
    setFile(null);
    setPreviewData(null);
    setPreviewError(null);
    setFileError(null);
    setPreviewing(false);
    setCommitting(false);
    setFilter('all');
    setPage(1);
  };

  const close = () => {
    if (committing) return;
    reset();
    onClose();
  };

  const loadPreview = async (nextFile: File | null) => {
    const requestId = previewRequest.current + 1;
    previewRequest.current = requestId;
    setFile(nextFile);
    setPreviewData(null);
    setPreviewError(null);
    setFileError(null);
    setPreviewing(false);
    setFilter('all');
    setPage(1);

    if (!nextFile) return;
    if (!isSupportedFile(nextFile)) {
      setFileError(t('masterImport.unsupportedFile'));
      return;
    }
    if (nextFile.size > MAX_FILE_SIZE) {
      setFileError(t('masterImport.fileTooLarge'));
      return;
    }

    setPreviewing(true);
    try {
      const result = await preview(nextFile);
      if (previewRequest.current === requestId) setPreviewData(result);
    } catch (error) {
      if (previewRequest.current === requestId) {
        setPreviewError(
          describeApiError(error, currentLanguage, {
            rejected: t('masterImport.requestRejected'),
            forbidden: t('masterImport.noPermission'),
            validation: t('masterImport.invalidFile'),
            unauthorized: t('masterImport.signInAgain'),
            notFound: t('masterImport.endpointUnavailable'),
            network: t('masterImport.networkError'),
            generic: t('masterImport.previewFailed'),
          })
        );
      }
    } finally {
      if (previewRequest.current === requestId) setPreviewing(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadTemplate();
      notifications.show({
        color: 'teal',
        title: t('masterImport.successTitle'),
        message: t('masterImport.templateDownloaded'),
      });
    } catch (error) {
      notifications.show({
        color: 'red',
        title: t('masterImport.failedTitle'),
        message: describeApiError(error, currentLanguage, {
          rejected: t('masterImport.requestRejected'),
          forbidden: t('masterImport.noPermission'),
          validation: t('masterImport.invalidFile'),
          unauthorized: t('masterImport.signInAgain'),
          notFound: t('masterImport.endpointUnavailable'),
          network: t('masterImport.networkError'),
          generic: t('masterImport.templateFailed'),
        }),
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleCommit = async () => {
    const token = previewData?.previewToken;
    if (!file || !token || !previewData?.canImport || previewData.invalidRows > 0) return;

    setCommitting(true);
    try {
      const result = await commit(file, token);
      notifications.show({
        color: 'teal',
        title: t('masterImport.successTitle'),
        message: t('masterImport.imported', { count: result.imported }),
      });
      onClose();
      reset();
    } catch (error) {
      notifications.show({
        color: 'red',
        title: t('masterImport.failedTitle'),
        message: describeApiError(error, currentLanguage, {
          rejected: t('masterImport.requestRejected'),
          forbidden: t('masterImport.noPermission'),
          validation: t('masterImport.invalidFile'),
          unauthorized: t('masterImport.signInAgain'),
          notFound: t('masterImport.endpointUnavailable'),
          network: t('masterImport.networkError'),
          generic: t('masterImport.importFailed'),
        }),
      });
    } finally {
      setCommitting(false);
    }
  };

  const rows = previewData?.rows ?? [];
  const filteredRows = rows.filter((row) => {
    if (filter === 'invalid') return row.errors.length > 0;
    if (filter === 'valid') return row.errors.length === 0;
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const visibleRows = filteredRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const canCommit =
    Boolean(previewData?.canImport && previewData.previewToken) && previewData?.invalidRows === 0;

  return (
    <Modal.Root
      opened={opened}
      onClose={close}
      size={1000}
      radius="lg"
      padding={0}
      centered
      closeOnClickOutside={!committing}
      closeOnEscape={!committing}
    >
      <Modal.Overlay />
      <Modal.Content p={0} radius="lg">
        <Modal.Header px={19} py={19}>
          <Modal.Title style={{ flex: 1, padding: 0, margin: 0 }}>
            <Group gap="sm" wrap="nowrap">
              <ThemeIcon size={30} radius="md" color="primary" variant="light">
                <IconUpload size={16} />
              </ThemeIcon>
              <Stack gap={0}>
                <Text component="div" fw={700} c="primary.9">
                  {importTitle}
                </Text>
                <Text component="div" size="xs" c="dimmed">
                  {subtitle ?? t('masterImport.subtitle')}
                </Text>
              </Stack>
            </Group>
          </Modal.Title>
          <Modal.CloseButton aria-label={t('close')} />
        </Modal.Header>
        <Modal.Body p={0}>
          <Stack gap={0}>
            <Stack gap={20} px={20} pt={21} pb={22}>
              <Paper withBorder p="sm" radius="md" bg="gray.0">
                <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                  <div>
                    <Text size="sm" fw={700}>
                      {t('masterImport.templateTitle')}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {t('masterImport.templateDescription')}
                    </Text>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    leftSection={<IconDownload size={14} />}
                    loading={downloading}
                    disabled={!canRead}
                    onClick={handleDownload}
                  >
                    {t('masterImport.downloadTemplate')}
                  </Button>
                </Group>
                {!canRead && (
                  <Text size="xs" c="dimmed" mt="xs">
                    {t('masterImport.templateNoPermission')}
                  </Text>
                )}
              </Paper>

              <MasterImportFileDropzone
                file={file}
                rowCount={previewData?.totalRows}
                maxFileSize={MAX_FILE_SIZE}
                disabled={!canCreate || committing}
                onDrop={loadPreview}
                onReject={handleFileReject}
              />

              {fileError && (
                <Alert color="red" icon={<IconAlertCircle size={16} />}>
                  {fileError}
                </Alert>
              )}
              {previewError && (
                <Alert color="red" icon={<IconAlertCircle size={16} />}>
                  {previewError}
                </Alert>
              )}
              {previewing && (
                <Text size="sm" c="dimmed">
                  {t('masterImport.checking')}
                </Text>
              )}

              {previewData?.kind === 'PRODUCT' && <ProductImportPreview preview={previewData} />}
              {previewData && previewData.kind !== 'PRODUCT' && (
                <Stack gap="sm">
                  <Group gap="xs" wrap="wrap">
                    <Badge color="gray">
                      {t('masterImport.totalRows', { count: previewData.totalRows })}
                    </Badge>
                    {previewData.totalInvoices !== undefined && invoiceCountLabel && (
                      <Badge color="blue">{invoiceCountLabel(previewData.totalInvoices)}</Badge>
                    )}
                    <Badge color="teal">
                      {t('masterImport.validRows', { count: previewData.validRows })}
                    </Badge>
                    <Badge color={previewData.invalidRows > 0 ? 'red' : 'gray'}>
                      {t('masterImport.invalidRows', { count: previewData.invalidRows })}
                    </Badge>
                  </Group>

                  {previewData.invalidRows > 0 && (
                    <Alert color="red" icon={<IconAlertCircle size={16} />}>
                      {t('masterImport.fixRowsBeforeImport')}
                    </Alert>
                  )}
                  {previewData.warnings?.map((warning) => (
                    <Alert
                      key={warning.account}
                      color="yellow"
                      icon={<IconAlertCircle size={16} />}
                    >
                      {warningLabel
                        ? warningLabel(warning.account)
                        : currentLanguage === 'id'
                          ? warning.message
                          : `Old invoice balance for account ${warning.account} differs from beginning balance.`}
                    </Alert>
                  ))}
                  {!canCommit && previewData.invalidRows === 0 && (
                    <Alert color="yellow" icon={<IconAlertCircle size={16} />}>
                      {t('masterImport.previewNotImportable')}
                    </Alert>
                  )}
                  {previewData.canImport && previewData.invalidRows === 0 && (
                    <Alert color="teal">{t('masterImport.readyToImport')}</Alert>
                  )}

                  <Select
                    label={t('masterImport.rowFilter')}
                    data={(['all', 'invalid', 'valid'] as const).map((value) => ({
                      value,
                      label: t(`masterImport.filters.${value}`),
                    }))}
                    value={filter}
                    onChange={(value) => {
                      setFilter((value as RowFilter | null) ?? 'all');
                      setPage(1);
                    }}
                    allowDeselect={false}
                    w={{ base: '100%', sm: 220 }}
                  />

                  <MasterImportPreviewTable
                    columns={previewData.columns}
                    rows={visibleRows}
                    rowLabel={t('masterImport.colRow')}
                    errorTitle={t('masterImport.colErrors')}
                    errorLabel={t('masterImport.noErrors')}
                    noRowsLabel={t('masterImport.noRows')}
                  />

                  {filteredRows.length > PAGE_SIZE && (
                    <Group justify="space-between" align="center">
                      <Text size="xs" c="dimmed">
                        {t('masterImport.showingRows', {
                          from: (page - 1) * PAGE_SIZE + 1,
                          to: Math.min(page * PAGE_SIZE, filteredRows.length),
                          total: filteredRows.length,
                        })}
                      </Text>
                      <Pagination total={totalPages} value={page} onChange={setPage} size="sm" />
                    </Group>
                  )}
                </Stack>
              )}
            </Stack>

            <Divider />
            <Group justify="flex-end" gap="sm" px={20} py="md">
              <Button size="sm" variant="default" onClick={close} disabled={committing}>
                {t('cancel')}
              </Button>
              <Button
                color="primary"
                size="sm"
                loading={committing}
                disabled={!canCommit || previewing || committing}
                onClick={handleCommit}
              >
                {saveLabel}
              </Button>
            </Group>
          </Stack>
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
}

export default MasterImportModal;
