import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  FileButton,
  Group,
  Modal,
  Paper,
  Stack,
  Stepper,
  Text,
  ThemeIcon,
} from '@mantine/core';
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconFileSpreadsheet,
  IconUpload,
} from '@tabler/icons-react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/i18n';
import { useAuthStore } from '@/store/useAuthentications';
import { useMyGrants } from '@/module/user-management';
import {
  journalImportFileError,
  type JournalImportPreview as JournalImportPreviewModel,
  type JournalImportResult,
} from '../../domain/journalImport';
import { journalImportFailure } from '../../infrastructure/journalImportApi';
import { useJournalImport } from '../hooks/useJournalImport';
import { JournalImportDoneStep } from './JournalImportDoneStep';
import { JournalImportPreview } from './JournalImportPreview';
import { JournalImportTemplateStep } from './JournalImportTemplateStep';
import classes from './JournalImportModal.module.css';

interface JournalImportModalProps {
  opened: boolean;
  onClose: () => void;
}

export const JournalImportModal = ({ opened, onClose }: JournalImportModalProps) => {
  const { t } = useTranslation('journalEntries');
  const queryClient = useQueryClient();
  const { template, preview: previewMutation, commit } = useJournalImport();
  const { can, isReady } = useMyGrants();
  const canCreate = isReady && can('JP-GL', 'create');
  const canRead = isReady && can('JP-GL', 'read');
  const accessToken = useAuthStore((state) => state.accessToken);
  const generation = useRef(0);
  const fileReset = useRef<() => void>(null);
  const [step, setStep] = useState<0 | 1>(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<JournalImportPreviewModel | null>(null);
  const [result, setResult] = useState<JournalImportResult | null>(null);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<string[]>([]);

  const reset = () => {
    generation.current += 1;
    fileReset.current?.();
    setStep(0);
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
    setDetails([]);
    setPage(0);
  };

  useEffect(() => {
    generation.current += 1;
    setStep(0);
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
    setDetails([]);
    setPage(0);
  }, [accessToken]);

  const close = () => {
    if (commit.isPending) return;
    reset();
    onClose();
  };

  const selectFile = (selected: File | null) => {
    generation.current += 1;
    setPreview(null);
    setResult(null);
    setPage(0);
    setDetails([]);
    const problem = selected ? journalImportFileError(selected) : null;
    setError(problem ? t(`import.file${problem === 'type' ? 'Type' : 'Size'}`) : null);
    setFile(problem ? null : selected);
  };

  const backToTemplate = () => {
    fileReset.current?.();
    selectFile(null);
    setStep(0);
  };

  const runPreview = async () => {
    if (!file || !canCreate || previewMutation.isPending) return;
    const { current } = generation;
    setError(null);
    setDetails([]);
    try {
      const response = await previewMutation.mutateAsync(file);
      if (current !== generation.current) return;
      setPreview(response);
      setPage(0);
    } catch (failure) {
      if (current !== generation.current) return;
      const info = journalImportFailure(failure);
      setError(info.message || t('import.errorTitle'));
      setDetails(info.details.map((item) => `${item.row}: ${item.message}`));
    }
  };

  const runCommit = async () => {
    if (
      !file ||
      !preview ||
      !canCreate ||
      commit.isPending ||
      !preview.canImport ||
      preview.invalidRows !== 0 ||
      preview.validRows === 0 ||
      !preview.previewToken
    ) {
      return;
    }
    const { current } = generation;
    setError(null);
    setDetails([]);
    try {
      const response = await commit.mutateAsync({ file, token: preview.previewToken });
      if (current !== generation.current) return;
      setResult(response);
      setPreview(null);
    } catch (failure) {
      if (current !== generation.current) return;
      const info = journalImportFailure(failure);
      if (info.status === 409 && info.code === 'IMPORT_ALREADY_COMPLETED') {
        setError(t('import.duplicate'));
        queryClient.invalidateQueries({ queryKey: ['journal_history'] });
      } else if (info.uncertain) {
        setError(t('import.uncertain'));
        queryClient.invalidateQueries({ queryKey: ['journal_history'] });
      } else {
        setError(
          info.code === 'JOURNAL_IMPORT_INVALID'
            ? info.message
            : info.message || t('import.retryPreview')
        );
      }
      setDetails(info.details.map((item) => `${item.row}: ${item.message}`));
      setPreview(null);
    }
  };

  const canCommit = Boolean(
    file &&
    preview &&
    canCreate &&
    preview.canImport &&
    preview.invalidRows === 0 &&
    preview.validRows > 0 &&
    preview.previewToken
  );

  return (
    <Modal
      opened={opened}
      onClose={close}
      title={
        <Group gap="md" wrap="nowrap">
          <ThemeIcon size={42} radius="md" variant="light" color="primary">
            <IconFileSpreadsheet size={22} />
          </ThemeIcon>
          <Stack gap={1}>
            <Text fw={700} fz="lg" c="dark.9">
              {t('import.title')}
            </Text>
            <Text size="sm" c="dimmed">
              {t('import.subtitle')}
            </Text>
          </Stack>
        </Group>
      }
      size="84rem"
      radius="lg"
      centered
      classNames={{ content: classes.content }}
      closeOnClickOutside={!commit.isPending}
      closeOnEscape={!commit.isPending}
      styles={{
        content: {
          display: 'flex',
          flexDirection: 'column',
          maxHeight: 'min(90vh, 920px)',
        },
        header: {
          borderBottom: '1px solid var(--jurnal-color-border-subtle)',
          padding: '20px 28px',
          flexShrink: 0,
        },
        body: { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, padding: 0 },
      }}
    >
      <Box
        px={{ base: 'md', sm: 'xl' }}
        py="xl"
        style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}
      >
        <Stepper active={result ? 2 : step} allowNextStepsSelect={false} size="sm" mb="xl">
          <Stepper.Step
            label={t('import.stepTemplate')}
            description={t('import.stepTemplateHint')}
          />
          <Stepper.Step label={t('import.stepUpload')} description={t('import.stepUploadHint')} />
          <Stepper.Step label={t('import.stepDone')} description={t('import.stepDoneHint')} />
        </Stepper>

        {result ? (
          <JournalImportDoneStep result={result} />
        ) : step === 0 ? (
          <JournalImportTemplateStep
            onDownload={() => template.mutate()}
            isDownloading={template.isPending}
            hasDownloadError={template.isError}
            canRead={canRead}
            canCreate={canCreate}
            isReady={isReady}
          />
        ) : (
          <Stack gap="lg">
            <Stack gap={3}>
              <Text fw={700} fz="lg">
                {t('import.uploadTitle')}
              </Text>
              <Text size="sm" c="dimmed">
                {t('import.uploadHint')}
              </Text>
            </Stack>
            <Paper withBorder radius="lg" p="lg">
              <Group justify="space-between" gap="md" wrap="wrap">
                <Group gap="md" wrap="nowrap" style={{ minWidth: 0 }}>
                  <ThemeIcon size={42} radius="md" color="primary" variant="light">
                    <IconFileSpreadsheet size={22} />
                  </ThemeIcon>
                  <Stack gap={2} style={{ minWidth: 0 }}>
                    <Text size="sm" fw={600} lineClamp={1}>
                      {file?.name || t('import.choose')}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {t('import.fileHint')}
                    </Text>
                  </Stack>
                </Group>
                <FileButton onChange={selectFile} accept=".xlsx,.xls,.csv" resetRef={fileReset}>
                  {(props) => (
                    <Button
                      {...props}
                      variant="default"
                      leftSection={<IconUpload size={17} />}
                      disabled={!canCreate || previewMutation.isPending || commit.isPending}
                    >
                      {file ? t('import.changeFile') : t('import.choose')}
                    </Button>
                  )}
                </FileButton>
              </Group>
            </Paper>
            {error && (
              <Alert
                icon={<IconAlertCircle size={18} />}
                color="red"
                title={t('import.errorTitle')}
                role="alert"
              >
                <Text size="sm">{error}</Text>
                {details.map((detail) => (
                  <Text key={detail} size="xs">
                    {detail}
                  </Text>
                ))}
              </Alert>
            )}
            {preview && (
              <JournalImportPreview preview={preview} page={page} onPageChange={setPage} />
            )}
          </Stack>
        )}
      </Box>

      <Divider />
      <Box px={{ base: 'md', sm: 'xl' }} py="md" style={{ flexShrink: 0 }}>
        {result ? (
          <Group justify="flex-end">
            <Button leftSection={<IconCheck size={17} />} onClick={close}>
              {t('import.close')}
            </Button>
          </Group>
        ) : step === 0 ? (
          <Group justify="space-between">
            <Button variant="subtle" color="gray" onClick={close}>
              {t('import.cancel')}
            </Button>
            <Button
              rightSection={<IconArrowRight size={17} />}
              onClick={() => setStep(1)}
              disabled={!canCreate}
            >
              {t('import.continue')}
            </Button>
          </Group>
        ) : (
          <Group justify="space-between">
            <Button
              variant="default"
              leftSection={<IconArrowLeft size={17} />}
              onClick={backToTemplate}
              disabled={commit.isPending}
            >
              {t('import.back')}
            </Button>
            {preview ? (
              <Button
                leftSection={<IconCheck size={17} />}
                onClick={runCommit}
                loading={commit.isPending}
                disabled={!canCommit}
              >
                {t('import.save', { count: preview.validTransactions })}
              </Button>
            ) : (
              <Button
                onClick={runPreview}
                loading={previewMutation.isPending}
                disabled={!file || !canCreate}
              >
                {t('import.preview')}
              </Button>
            )}
          </Group>
        )}
      </Box>
    </Modal>
  );
};
