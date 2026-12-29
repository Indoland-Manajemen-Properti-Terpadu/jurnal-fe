import { useState } from 'react';
import { Alert, Button, Group, Loader, Paper, Stack, Text, ThemeIcon } from '@mantine/core';
import { MIME_TYPES } from '@mantine/dropzone';
import { IconCircleCheck, IconDownload, IconUpload } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import CustomDropzone from '@/components/Dropzone/CustomDropzone';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import type { BudgetAccount, BudgetLine } from '../../domain/budget';
import {
  BUDGET_IMPORT_MAX_BYTES,
  budgetImportFileIssue,
  type BudgetImportPreview as Preview,
} from '../../domain/budgetImport';
import {
  applyBudgetImport,
  budgetImportError,
  downloadBudgetImportTemplate,
  previewBudgetImport,
} from '../../infrastructure/budgetImportApi';
import { BudgetImportPreview } from './BudgetImportPreview';

type Props = {
  opened: boolean;
  onClose: () => void;
  onApply: (lines: BudgetLine[]) => void;
  year: number;
  revision: number;
  lines: BudgetLine[];
  accounts: BudgetAccount[];
};

export function BudgetImportModal({
  opened,
  onClose,
  onApply,
  year,
  revision,
  lines,
  accounts,
}: Props) {
  const { t } = useTranslation('budgeting');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<'template' | 'preview' | 'apply' | null>(null);
  const close = () => {
    if (busy) return;
    setFile(null);
    setPreview(null);
    setError('');
    onClose();
  };
  const download = async () => {
    setError('');
    setBusy('template');
    try {
      const blob = await downloadBudgetImportTemplate(year, revision, lines);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `template-impor-anggaran-${year}.xlsx`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (failure) {
      setError(await budgetImportError(failure, t('importTemplateFailed')));
    } finally {
      setBusy(null);
    }
  };
  const selectFile = async (selected: File) => {
    setFile(null);
    setPreview(null);
    const issue = budgetImportFileIssue(selected);
    if (issue) {
      setError(t(issue === 'type' ? 'importFileType' : 'importFileSize'));
      return;
    }
    setFile(selected);
    setError('');
    setBusy('preview');
    try {
      setPreview(await previewBudgetImport(year, revision, selected));
    } catch (failure) {
      setError(await budgetImportError(failure, t('importPreviewFailed')));
    } finally {
      setBusy(null);
    }
  };
  const apply = async () => {
    if (
      !file ||
      !preview?.canApply ||
      !preview.canImport ||
      preview.invalidRows ||
      !preview.previewToken
    ) {
      return;
    }
    setBusy('apply');
    setError('');
    try {
      const result = await applyBudgetImport(year, revision, file, preview.previewToken);
      if (result.replaceAll !== false) throw new Error('Unexpected replaceAll response');
      onApply(result.lines);
      setBusy(null);
      close();
    } catch (failure) {
      setError(await budgetImportError(failure, t('importApplyFailed')));
      setPreview(null);
      setBusy(null);
    }
  };
  return (
    <ModalFrame
      opened={opened}
      onClose={close}
      size="min(1180px, 94vw)"
      scrollBody
      title={
        <Group gap="sm" wrap="nowrap">
          <ThemeIcon size={40} radius="md" variant="light">
            <IconUpload size={20} />
          </ThemeIcon>
          <Stack gap={0}>
            <Text fw={700}>{t('importTitle', { year })}</Text>
            <Text size="sm" c="dimmed">
              {t('importSubtitle')}
            </Text>
          </Stack>
        </Group>
      }
      footer={
        <>
          <Button variant="default" onClick={close} disabled={!!busy}>
            {t('cancel')}
          </Button>
          <Button
            onClick={apply}
            loading={busy === 'apply'}
            disabled={
              !!busy ||
              !file ||
              !preview?.canApply ||
              !preview.canImport ||
              !!preview.invalidRows ||
              !preview.previewToken
            }
          >
            {preview?.canApply && preview.canImport && !preview.invalidRows && preview.previewToken
              ? t('importApplyCount', { count: preview.validRows })
              : t('importApply')}
          </Button>
        </>
      }
    >
      <Stack gap="md">
        <Paper withBorder p="md" radius="md" bg="gray.0">
          <Group justify="space-between" gap="sm">
            <Stack gap={2}>
              <Text fw={600} size="sm">
                {t('importTemplateTitle')}
              </Text>
              <Text size="sm" c="dimmed">
                {t('importTemplateHelp')}
              </Text>
            </Stack>
            <Button
              variant="default"
              leftSection={<IconDownload size={16} />}
              loading={busy === 'template'}
              disabled={!!busy}
              onClick={download}
            >
              {t('importDownloadTemplate')}
            </Button>
          </Group>
        </Paper>
        <CustomDropzone
          title={t('importFileLabel')}
          required
          description={
            <>
              {t('importFileDropPrompt')}{' '}
              <Text span fw={600} c="primary.8">
                {t('importFileDropAction')}
              </Text>
            </>
          }
          subDescription={t('importFileHint')}
          idleIcon={<IconUpload size={28} color="var(--jurnal-color-text-secondary)" />}
          style={{ background: 'var(--jurnal-color-bg-subtle)' }}
          replaceDescription={
            <>
              {t('importReplacePrompt')}:{' '}
              <Text span fw={600} c="primary.8">
                {t('importFileDropAction')}
              </Text>
            </>
          }
          files={file ? [file] : []}
          fileCardBackground="var(--jurnal-color-surface)"
          fileNameWeight={600}
          fileDescription={(selectedFile) => {
            const type = selectedFile.name.toLowerCase().endsWith('.csv') ? 'CSV' : 'XLSX';
            return preview ? (
              <Group gap={4} wrap="nowrap">
                <IconCircleCheck size={14} color="var(--jurnal-color-success-strong)" />
                <Text size="xs" c="dimmed">
                  {t('importFileRead', { type, count: preview.totalRows })}
                </Text>
              </Group>
            ) : (
              <Text size="xs" c="dimmed">
                {type} · {Math.max(1, Math.round(selectedFile.size / 1024))} KB
              </Text>
            );
          }}
          removeColor="red"
          compactWhenFiles
          onRemoveFile={(name) => {
            if (file?.name !== name || busy) return;
            setFile(null);
            setPreview(null);
            setError('');
          }}
          handleDrop={(files) => {
            if (files[0]) selectFile(files[0]);
          }}
          onReject={(items) => {
            if (items[0]) selectFile(items[0].file);
          }}
          accept={[MIME_TYPES.xlsx, MIME_TYPES.csv]}
          maxSize={BUDGET_IMPORT_MAX_BYTES}
          multiple={false}
          disabled={!!busy}
        />
        {busy === 'preview' && (
          <Group gap="xs">
            <Loader size="sm" />
            <Text size="sm">{t('importPreviewLoading')}</Text>
          </Group>
        )}
        {error && <Alert color="red">{error}</Alert>}
        {preview && <BudgetImportPreview key={file?.name} preview={preview} accounts={accounts} />}
      </Stack>
    </ModalFrame>
  );
}
