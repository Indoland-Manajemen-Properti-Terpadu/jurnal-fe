import { useRef, useState } from 'react';
import { Alert, Button, Group, Loader, Paper, Stack, Text, ThemeIcon } from '@mantine/core';
import { MIME_TYPES, type FileRejection } from '@mantine/dropzone';
import { notifications } from '@mantine/notifications';
import { IconAlertCircle, IconCircleCheck, IconDownload, IconUpload } from '@tabler/icons-react';
import CustomDropzone from '@/components/Dropzone/CustomDropzone';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { useTranslation } from '@/i18n';
import { describeApiError } from '@/lib/http/apiError';
import type { MasterImportPreview } from '@/lib/http/masterImport';
import { MasterImportRowsPreview } from './MasterImportRowsPreview';
import type { MasterImportSummaryColumn } from './MasterImportPreviewTable';
import { ProductImportPreview } from './ProductImportPreview';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

interface MasterImportModalProps {
  importTitle: string;
  subtitle?: string;
  warningLabel?: (account: string) => string;
  invoiceCountLabel?: (count: number) => string;
  saveLabel: string;
  /** Names the number of rows on the save button once all of them are ready. */
  saveCountLabel?: (count: number) => string;
  summaryColumns?: MasterImportSummaryColumn[];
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
  saveCountLabel,
  summaryColumns,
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
  const previewRequest = useRef(0);

  const handleFileReject = (rejections: FileRejection[]) => {
    previewRequest.current += 1;
    setFile(null);
    setPreviewData(null);
    setPreviewError(null);
    setPreviewing(false);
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

  const canCommit =
    Boolean(previewData?.canImport && previewData.previewToken) && previewData?.invalidRows === 0;

  const prompt = (label: string) => (
    <>
      {label}{' '}
      <Text component="span" fw={600} c="primary.8">
        {t('masterImport.chooseFile')}
      </Text>
    </>
  );

  return (
    <ModalFrame
      opened={opened}
      onClose={close}
      size="min(1180px, 94vw)"
      scrollBody="calc(90dvh - 160px)"
      title={
        <Group gap="sm" align="flex-start" wrap="nowrap">
          <ThemeIcon size={48} radius="md" color="primary" variant="light">
            <IconUpload size={22} />
          </ThemeIcon>
          <Stack gap={2}>
            <Text fw={700} fz="md" c="dark.9">
              {importTitle}
            </Text>
            <Text size="sm" fw={400} c="dimmed" lh={1.4}>
              {subtitle ?? t('masterImport.subtitle')}
            </Text>
          </Stack>
        </Group>
      }
      footer={
        <>
          <Button variant="default" onClick={close} disabled={committing}>
            {t('cancel')}
          </Button>
          {previewData && (
            <Button loading={committing} disabled={!canCommit || previewing} onClick={handleCommit}>
              {canCommit && saveCountLabel ? saveCountLabel(previewData.validRows) : saveLabel}
            </Button>
          )}
        </>
      }
    >
      <Paper withBorder radius="md" p="md" bg="gray.0">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Text fw={600} size="sm">
              {t('masterImport.templateTitle')}
            </Text>
            <Text size="xs" c="dimmed">
              {t('masterImport.templateDescription')}
            </Text>
          </Stack>
          <Button
            variant="default"
            leftSection={<IconDownload size={16} />}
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
      {canCreate && (
        <CustomDropzone
          title={t('masterImport.fileLabel')}
          required
          description={prompt(t('masterImport.dropPrompt'))}
          subDescription={t('masterImport.fileDescription')}
          replaceDescription={
            <Text span inherit c="dark.9">
              {prompt(t('masterImport.replaceFile'))}
            </Text>
          }
          style={file ? { background: 'var(--jurnal-color-bg-subtle)' } : undefined}
          fileCardBackground="var(--jurnal-color-surface)"
          fileNameWeight={600}
          fileDescription={(selected) => {
            const type = selected.name.toLowerCase().endsWith('.csv') ? 'CSV' : 'XLSX';
            if (previewData) {
              return (
                <Group gap={4} wrap="nowrap">
                  <IconCircleCheck size={14} color="var(--jurnal-color-success-strong)" />
                  <Text size="xs" c="dimmed">
                    {type} · {t('masterImport.rowsRead', { count: previewData.totalRows })}
                  </Text>
                </Group>
              );
            }
            return (
              <Text size="xs" c="dimmed">
                {type} · {Math.max(1, Math.round(selected.size / 1024))} KB
              </Text>
            );
          }}
          accept={{ [MIME_TYPES.xlsx]: ['.xlsx'], [MIME_TYPES.csv]: ['.csv'] }}
          maxSize={MAX_FILE_SIZE}
          files={file ? [file] : []}
          handleDrop={(files) => files[0] && loadPreview(files[0])}
          onReject={handleFileReject}
          onRemoveFile={() => loadPreview(null)}
          removeColor="red"
          removeDisabled={committing}
          multiple={false}
          disabled={committing}
          compactWhenFiles
        />
      )}
      {(fileError || previewError) && (
        <Alert color="red" variant="light" icon={<IconAlertCircle size={16} />}>
          {fileError ?? previewError}
        </Alert>
      )}
      {previewing && (
        <Group gap="xs" justify="center" py="sm">
          <Loader size="sm" />
          <Text size="sm" c="dimmed">
            {t('masterImport.checking')}
          </Text>
        </Group>
      )}
      {previewData?.kind === 'PRODUCT' && (
        <ProductImportPreview
          key={previewData.previewToken ?? `${file?.name}-${file?.lastModified}`}
          preview={previewData}
        />
      )}
      {previewData && previewData.kind !== 'PRODUCT' && (
        <MasterImportRowsPreview
          key={previewData.previewToken ?? `${file?.name}-${file?.lastModified}`}
          preview={previewData}
          summaryColumns={summaryColumns}
          warningLabel={warningLabel}
          invoiceCountLabel={invoiceCountLabel}
        />
      )}
    </ModalFrame>
  );
}

export default MasterImportModal;
