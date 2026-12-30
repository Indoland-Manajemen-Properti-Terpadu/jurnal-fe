import { useRef, useState } from 'react';
import { Alert, Button, Group, Loader, Paper, Stack, Text, ThemeIcon } from '@mantine/core';
import { MIME_TYPES } from '@mantine/dropzone';
import { IconCircleCheck, IconDownload, IconUpload } from '@tabler/icons-react';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import CustomDropzone from '@/components/Dropzone/CustomDropzone';
import { useTranslation } from '@/i18n';
import type { OpeningRow } from '../../domain/beginningBalance';
import {
  UnknownOpeningAccountsError,
  type OpeningBalanceImportPreview,
  type OpeningBalanceImportApplied,
} from '../../domain/openingBalanceImport';
import { buildBalanceLines } from '../../domain/openingBalanceRules';
import {
  applyOpeningBalanceImport,
  downloadOpeningBalanceTemplate,
  previewOpeningBalanceImport,
} from '../../infrastructure/openingBalanceImportApi';
import { OpeningBalanceImportPreviewTable } from './OpeningBalanceImportPreviewTable';
import { errorMessage } from '../../infrastructure/draftBalanceApi';

const MAX_BYTES = 5 * 1024 * 1024;
interface Props {
  opened: boolean;
  rows: OpeningRow[];
  onClose: () => void;
  onApply: (result: OpeningBalanceImportApplied) => void;
}

export function OpeningBalanceImportModal({ opened, rows, onClose, onApply }: Readonly<Props>) {
  const { t } = useTranslation('beginningBalances');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<OpeningBalanceImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const generation = useRef(0);

  const close = () => {
    if (applying) return;
    clear();
    onClose();
  };

  const clear = () => {
    generation.current += 1;
    setFile(null);
    setPreview(null);
    setError(null);
    setLoading(false);
  };

  const select = async (selected: File) => {
    clear();
    const { current } = generation;
    setFile(selected);
    if (!/\.(xlsx|csv)$/i.test(selected.name) || selected.size > MAX_BYTES) {
      setError(t(selected.size > MAX_BYTES ? 'import.fileTooLarge' : 'import.invalidFile'));
      return;
    }
    setLoading(true);
    try {
      const result = await previewOpeningBalanceImport(selected);
      if (current === generation.current) setPreview(result);
    } catch (reason) {
      if (current === generation.current) setError(errorMessage(reason, t('import.previewFailed')));
    } finally {
      if (current === generation.current) setLoading(false);
    }
  };

  const download = async () => {
    setDownloading(true);
    setError(null);
    try {
      const blob = await downloadOpeningBalanceTemplate(buildBalanceLines(rows));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'template-saldo-awal.xlsx';
      link.click();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setError(errorMessage(reason, t('import.downloadFailed')));
    } finally {
      setDownloading(false);
    }
  };

  const apply = async () => {
    if (
      !file ||
      preview?.kind !== 'OPENING_BALANCE' ||
      !preview.canApply ||
      !preview.canImport ||
      preview.invalidRows > 0 ||
      !preview.previewToken
    ) {
      return;
    }
    const { current } = generation;
    setApplying(true);
    setError(null);
    try {
      const result = await applyOpeningBalanceImport(file, preview.previewToken);
      if (current !== generation.current) return;
      onApply(result);
      setFile(null);
      setPreview(null);
      onClose();
    } catch (reason) {
      if (current !== generation.current) return;
      setPreview(null);
      setError(
        reason instanceof UnknownOpeningAccountsError
          ? t('import.unknownAccounts', { count: reason.count })
          : errorMessage(reason, t('import.applyFailed'))
      );
    } finally {
      if (current === generation.current) setApplying(false);
    }
  };

  const prompt = (label: string) => (
    <>
      {label}{' '}
      <Text component="span" fw={600} c="primary.8">
        {t('import.fileDropAction')}
      </Text>
    </>
  );

  return (
    <ModalFrame
      opened={opened}
      onClose={close}
      size="min(1180px, 94vw)"
      scrollBody="calc(90dvh - 150px)"
      title={
        <Group gap="sm" align="flex-start" wrap="nowrap">
          <ThemeIcon size={48} radius="md" color="primary" variant="light">
            <IconUpload size={22} />
          </ThemeIcon>
          <Stack gap={2}>
            <Text fw={700} fz="md" c="dark.9">
              {t('import.title')}
            </Text>
            <Text size="sm" fw={400} c="dimmed" lh={1.4}>
              {t('import.subtitle')}
            </Text>
          </Stack>
        </Group>
      }
      footer={
        <>
          <Button variant="default" onClick={close} disabled={applying}>
            {t('import.cancel')}
          </Button>
          {preview && (
            <Button
              onClick={apply}
              loading={applying}
              disabled={
                preview.kind !== 'OPENING_BALANCE' ||
                !preview.canApply ||
                !preview.canImport ||
                !preview.previewToken ||
                preview.invalidRows > 0
              }
            >
              {t('import.apply', { count: preview.totalRows })}
            </Button>
          )}
        </>
      }
    >
      <Paper withBorder radius="md" p="md" bg="gray.0">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Stack gap={4}>
            <Text fw={600} size="sm">
              {t('import.templateTitle')}
            </Text>
            <Text size="xs" c="dimmed">
              {t('import.templateHint')}
            </Text>
          </Stack>
          <Button
            variant="default"
            leftSection={<IconDownload size={16} />}
            onClick={download}
            loading={downloading}
          >
            {t('import.download')}
          </Button>
        </Group>
      </Paper>
      <CustomDropzone
        title={t('import.fileLabel')}
        required
        description={prompt(t('import.fileDropPrompt'))}
        subDescription={t('import.fileHint')}
        replaceDescription={
          <Text span inherit c="dark.9">
            {prompt(t('import.fileReplacePrompt'))}
          </Text>
        }
        style={file ? { background: 'var(--jurnal-color-bg-subtle)' } : undefined}
        fileCardBackground="var(--jurnal-color-surface)"
        fileNameWeight={600}
        fileDescription={(selected) => {
          const type = selected.name.toLowerCase().endsWith('.csv') ? 'CSV' : 'XLSX';
          if (preview) {
            return (
              <Group gap={4} wrap="nowrap">
                <IconCircleCheck size={14} color="var(--jurnal-color-success-strong)" />
                <Text size="xs" c="dimmed">
                  {t('import.fileRead', { type, count: preview.totalRows })}
                </Text>
              </Group>
            );
          }
          return (
            <Text size="xs" c="dimmed">
              {t('import.fileSize', {
                type,
                size: Math.max(1, Math.round(selected.size / 1024)),
              })}
            </Text>
          );
        }}
        accept={{ [MIME_TYPES.xlsx]: ['.xlsx'], [MIME_TYPES.csv]: ['.csv'] }}
        maxSize={MAX_BYTES}
        files={file ? [file] : []}
        handleDrop={(files) => files[0] && select(files[0])}
        onReject={(rejections) => {
          const rejected = rejections[0]?.file;
          if (rejected) select(rejected);
        }}
        onRemoveFile={clear}
        removeColor="red"
        removeDisabled={applying}
        multiple={false}
        disabled={loading || applying}
        compactWhenFiles
      />
      {error && (
        <Alert color="red" variant="light">
          {error}
        </Alert>
      )}
      {loading && (
        <Group gap="xs" justify="center" py="sm">
          <Loader size="sm" />
          <Text size="sm" c="dimmed">
            {t('import.checking')}
          </Text>
        </Group>
      )}
      {preview && (
        <OpeningBalanceImportPreviewTable
          key={preview.previewToken ?? file?.name}
          preview={preview}
        />
      )}
    </ModalFrame>
  );
}
