import { useState } from 'react';
import { Alert, Anchor, Button, Group, Loader, Paper, Stack, Text, ThemeIcon } from '@mantine/core';
import {
  IconAlertCircle,
  IconCheck,
  IconCircleCheck,
  IconDownload,
  IconFileSpreadsheet,
  IconUpload,
} from '@tabler/icons-react';
import { MIME_TYPES } from '@mantine/dropzone';
import { Link } from 'react-router-dom';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import CustomDropzone from '@/components/Dropzone/CustomDropzone';
import { useTranslation } from '@/i18n';
import {
  PURCHASE_REQUEST_IMPORT_MAX_BYTES,
  purchaseRequestImportFileIssue,
  type PurchaseRequestImportFileIssue,
  type PurchaseRequestImportFilter,
  type PurchaseRequestImportPreview as Preview,
  type PurchaseRequestImportResult,
} from '@/module/purchases/domain/purchaseRequestImport';
import { saveBlob } from '@/module/purchases/presentation/components/shared/saveBlob';
import {
  usePurchaseRequestImportCommit,
  usePurchaseRequestImportPreview,
  usePurchaseRequestImportTemplate,
} from '@/module/purchases/presentation/hooks/usePurchaseRequestImport';
import { routes } from '@/router/routes';
import { RequestImportPreview } from './RequestImportPreview';

interface RequestImportModalProps {
  opened: boolean;
  onClose: () => void;
}

const templateName = 'template-impor-permintaan-pembelian.xlsx';

const detailPath = (id: string) => routes.purchases.requestDetail.replace(':id', id);

export const RequestImportModal = ({ opened, onClose }: Readonly<RequestImportModalProps>) => {
  const { t } = useTranslation('purchases');
  const [file, setFile] = useState<File | null>(null);
  const [fileIssue, setFileIssue] = useState<PurchaseRequestImportFileIssue | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [result, setResult] = useState<PurchaseRequestImportResult | null>(null);
  const [filter, setFilter] = useState<PurchaseRequestImportFilter>('all');
  const [page, setPage] = useState(1);
  const template = usePurchaseRequestImportTemplate();
  const previewRequest = usePurchaseRequestImportPreview();
  const commit = usePurchaseRequestImportCommit();
  const busy = template.isPending || previewRequest.isPending || commit.isPending;
  const canCommit = Boolean(
    file && preview?.previewToken && preview.canImport && preview.invalidRows === 0
  );

  const reset = () => {
    setFile(null);
    setFileIssue(null);
    setPreview(null);
    setResult(null);
    setFilter('all');
    setPage(1);
    template.reset();
    previewRequest.reset();
    commit.reset();
  };

  const close = () => {
    if (busy) return;
    reset();
    onClose();
  };

  const requestPreview = async (selectedFile: File) => {
    try {
      const nextPreview = await previewRequest.mutateAsync(selectedFile);
      setPreview(nextPreview);
      setFilter(nextPreview.invalidRows > 0 ? 'invalid' : 'all');
      setPage(1);
    } catch {
      // The hook shows a localized notification; selecting the file again retries preview.
    }
  };

  const chooseFile = (next: File | null) => {
    setPreview(null);
    setResult(null);
    setFilter('all');
    setPage(1);
    previewRequest.reset();
    commit.reset();
    if (!next) {
      setFile(null);
      setFileIssue(null);
      return;
    }
    const issue = purchaseRequestImportFileIssue(next);
    setFileIssue(issue);
    setFile(issue ? null : next);
    if (!issue) requestPreview(next);
  };

  const downloadTemplate = async () => {
    try {
      saveBlob(await template.mutateAsync(), templateName);
    } catch {
      // The hook shows a localized notification.
    }
  };

  const saveRequests = async () => {
    if (!file || !preview?.previewToken || !canCommit) return;
    try {
      setResult(await commit.mutateAsync({ file, previewToken: preview.previewToken }));
    } catch {
      // The hook shows a localized notification; the user can preview again with a fresh token.
    }
  };

  const footer = result ? (
    <Button onClick={close} disabled={busy}>
      {t('common.close')}
    </Button>
  ) : (
    <>
      <Button variant="default" onClick={close} disabled={busy}>
        {t('common.cancel')}
      </Button>
      {preview && (
        <Button onClick={saveRequests} loading={commit.isPending} disabled={!canCommit}>
          {t('requests.import.saveRequests', { count: preview.totalRequests })}
        </Button>
      )}
    </>
  );

  return (
    <ModalFrame
      opened={opened}
      onClose={close}
      title={
        <Group gap="sm" align="flex-start" wrap="nowrap">
          <ThemeIcon size={48} radius="md" color="primary" variant="light">
            <IconUpload size={22} />
          </ThemeIcon>
          <Stack gap={2}>
            <Text fw={700} fz="md" c="dark.9">
              {result ? t('requests.import.doneTitle') : t('requests.import.title')}
            </Text>
            {!result && (
              <Text size="sm" fw={400} c="dimmed" lh={1.4}>
                {t('requests.import.subtitle')}
              </Text>
            )}
          </Stack>
        </Group>
      }
      size="min(1180px, 94vw)"
      scrollBody
      footer={footer}
    >
      {result ? (
        <Stack gap="md">
          <Alert color="teal" variant="light" icon={<IconCheck size={16} />}>
            {t('requests.import.doneDescription', {
              requests: result.imported,
              lines: result.importedLines,
            })}
          </Alert>
          {result.requests.length > 0 && (
            <Stack gap="xs">
              <Text size="sm" fw={600}>
                {t('requests.import.draftLinks')}
              </Text>
              {result.requests.map((request) => (
                <Paper key={request.id} withBorder radius="md" p="sm">
                  <Group justify="space-between" wrap="wrap" gap="sm">
                    <Group gap="xs">
                      <ThemeIcon size={30} radius="md" color="primary" variant="light">
                        <IconFileSpreadsheet size={16} />
                      </ThemeIcon>
                      <Stack gap={0}>
                        <Anchor component={Link} to={detailPath(request.id)} fw={600} size="sm">
                          {request.transactionNumber}
                        </Anchor>
                        <Text size="xs" c="dimmed">
                          {t('requests.import.draftStatus')}
                        </Text>
                      </Stack>
                    </Group>
                    <Button
                      component={Link}
                      to={detailPath(request.id)}
                      size="xs"
                      variant="default"
                    >
                      {t('requests.import.openDraft')}
                    </Button>
                  </Group>
                </Paper>
              ))}
            </Stack>
          )}
        </Stack>
      ) : (
        <Stack gap="md">
          <Paper withBorder radius="md" p="md" bg="gray.0">
            <Group justify="space-between" align="center" wrap="wrap" gap="sm">
              <Stack gap={4}>
                <Text fw={600} size="sm">
                  {t('requests.import.templateTitle')}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('requests.import.templateDescription')}
                </Text>
              </Stack>
              <Button
                variant="default"
                leftSection={<IconDownload size={16} />}
                onClick={downloadTemplate}
                loading={template.isPending}
                disabled={busy}
              >
                {t('requests.import.downloadTemplate')}
              </Button>
            </Group>
          </Paper>

          <CustomDropzone
            title={t('requests.import.fileLabel')}
            required
            description={
              <>
                {t('requests.import.fileDropPrompt')}{' '}
                <Text component="span" fw={600} c="primary.8">
                  {t('requests.import.fileDropAction')}
                </Text>
              </>
            }
            subDescription={t('requests.import.fileHint')}
            fileDescription={(selectedFile) => {
              const type = selectedFile.name.toLocaleLowerCase().endsWith('.csv') ? 'CSV' : 'XLSX';
              if (preview) {
                return (
                  <Group gap={4} wrap="nowrap">
                    <IconCircleCheck size={14} color="var(--mantine-color-teal-6)" />
                    <Text size="xs" c="dimmed">
                      {t('requests.import.fileRead', { type, count: preview.totalRows })}
                    </Text>
                  </Group>
                );
              }
              return t('requests.import.fileSize', {
                type,
                size: Math.max(1, Math.round(selectedFile.size / 1024)),
              });
            }}
            replaceDescription={
              <>
                {t('requests.import.fileReplacePrompt')}{' '}
                <Text component="span" fw={600} c="primary.8">
                  {t('requests.import.fileDropAction')}
                </Text>
              </>
            }
            accept={[MIME_TYPES.csv, MIME_TYPES.xlsx]}
            maxSize={PURCHASE_REQUEST_IMPORT_MAX_BYTES}
            files={file ? [file] : []}
            handleDrop={(files) => chooseFile(files[0] ?? null)}
            onReject={(rejections) => {
              const rejectedFile = rejections[0]?.file;
              if (rejectedFile) chooseFile(rejectedFile);
            }}
            onRemoveFile={(name) => {
              if (file?.name === name) chooseFile(null);
            }}
            removeColor="red"
            multiple={false}
            disabled={busy}
            compactWhenFiles
          />
          {fileIssue && (
            <Alert color="red" variant="light" icon={<IconAlertCircle size={16} />}>
              {t(`requests.import.fileIssue.${fileIssue}`)}
            </Alert>
          )}
          {previewRequest.isPending && (
            <Group gap="xs" justify="center" py="sm">
              <Loader size="sm" />
              <Text size="sm" c="dimmed">
                {t('requests.import.previewLoading')}
              </Text>
            </Group>
          )}
          {preview && (
            <RequestImportPreview
              preview={preview}
              filter={filter}
              onFilterChange={(value) => {
                setFilter(value);
                setPage(1);
              }}
              page={page}
              onPageChange={setPage}
            />
          )}
        </Stack>
      )}
    </ModalFrame>
  );
};
