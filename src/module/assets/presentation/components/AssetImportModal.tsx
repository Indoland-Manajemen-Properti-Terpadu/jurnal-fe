import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActionIcon,
  Alert,
  Box,
  Button,
  Divider,
  Group,
  Modal,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import {
  IconAlertCircle,
  IconCheck,
  IconDownload,
  IconFileSpreadsheet,
  IconTrash,
  IconUpload,
} from '@tabler/icons-react';
import { useAuthStore } from '@/store/useAuthentications';
import { useMyGrants } from '@/module/user-management';
import { useTranslation } from '@/i18n';
import {
  ASSET_IMPORT_LIMITS,
  assetImportFileError,
  type AssetImportPreview,
} from '@/module/assets/domain/assetImport';
import { assetImportFailure } from '@/module/assets/infrastructure/assetImportApi';
import { useAssetImport } from '@/module/assets/presentation/hooks/useAssetImport';
import AssetImportPreviewPanel from './AssetImportPreviewPanel';
import classes from './AssetImportModal.module.css';

interface AssetImportModalProps {
  opened: boolean;
  onClose: () => void;
}

export const AssetImportModal = ({ opened, onClose }: AssetImportModalProps) => {
  const { t } = useTranslation('assetImports');
  const { can, isReady } = useMyGrants();
  const canCreate = isReady && can('JP-ASSET', 'create');
  const canRead = isReady && can('JP-ASSET', 'read');
  const accessToken = useAuthStore((state) => state.accessToken);
  const { template, preview: previewMutation, commit } = useAssetImport();
  const generation = useRef(0);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<AssetImportPreview | null>(null);
  const [result, setResult] = useState<{ imported: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [details, setDetails] = useState<string[]>([]);

  const reset = useCallback(() => {
    generation.current += 1;
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
    setDetails([]);
  }, []);

  useEffect(() => {
    if (opened) reset();
  }, [opened, accessToken, reset]);

  const close = () => {
    if (commit.isPending) {
      return;
    }
    reset();
    onClose();
  };

  const runPreview = async (selected: File) => {
    generation.current += 1;
    const { current } = generation;
    setFile(selected);
    setPreview(null);
    setResult(null);
    setError(null);
    setDetails([]);
    const problem = assetImportFileError(selected);
    if (problem) {
      setError(problem === 'type' ? t('fileType') : t('fileTooLarge'));
      setFile(null);
      return;
    }
    if (!canCreate) {
      setError(t('noAccess'));
      return;
    }
    try {
      const response = await previewMutation.mutateAsync(selected);
      if (current !== generation.current) {
        return;
      }
      setPreview(response);
    } catch (failure) {
      if (current !== generation.current) {
        return;
      }
      const info = assetImportFailure(failure);
      setError(info.message || t('previewError'));
      setDetails(info.details.map((item) => `${t('row')} ${item.row}: ${item.message}`));
    }
  };

  const removeFile = () => {
    generation.current += 1;
    setFile(null);
    setPreview(null);
    setError(null);
    setDetails([]);
  };

  const runCommit = async () => {
    if (!file || !preview?.canImport || !preview.previewToken || !canCreate || commit.isPending) {
      return;
    }
    const { current } = generation;
    setError(null);
    setDetails([]);
    try {
      const saved = await commit.mutateAsync({ file, token: preview.previewToken });
      if (current !== generation.current) {
        return;
      }
      setResult({ imported: saved.imported });
      setPreview(null);
    } catch (failure) {
      if (current !== generation.current) {
        return;
      }
      const info = assetImportFailure(failure);
      if (info.uncertain) setError(t('uncertain'));
      else if (info.status === 409) setError(t('duplicate'));
      else setError(info.message || t('retryPreview'));
      setDetails(info.details.map((item) => `${t('row')} ${item.row}: ${item.message}`));
      setPreview(null);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={close}
      title={
        <Group gap="md" wrap="nowrap">
          <ThemeIcon size={42} radius="md" variant="light" color="primary">
            <IconUpload size={21} />
          </ThemeIcon>
          <Stack gap={1}>
            <Text fw={700} c="dark.9">
              {t('title')}
            </Text>
            <Text size="sm" c="dimmed">
              {t('subtitle')}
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
        content: { display: 'flex', flexDirection: 'column', maxHeight: 'min(90vh, 920px)' },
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
        py="lg"
        style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}
      >
        <Stack gap="md">
          <Paper withBorder radius="md" p="md" className={classes.templateGuide}>
            <Group justify="space-between" align="center" gap="md">
              <Stack gap={3}>
                <Text fw={700} size="sm">
                  {t('templatePrompt')}
                </Text>
                <Text c="dimmed" size="sm">
                  {t('templateHint')}
                </Text>
              </Stack>
              <Button
                variant="default"
                leftSection={<IconDownload size={17} />}
                onClick={() => template.mutate()}
                loading={template.isPending}
                disabled={!canRead}
              >
                {t('downloadTemplate')}
              </Button>
            </Group>
          </Paper>

          {template.isError && (
            <Alert color="red" icon={<IconAlertCircle size={18} />}>
              {t('templateError')}
            </Alert>
          )}
          {!canCreate && isReady && <Alert color="orange">{t('noAccess')}</Alert>}

          <Stack gap={8}>
            <Text fw={600} size="sm">
              {t('fileLabel')}{' '}
              <Text component="span" c="red">
                *
              </Text>
            </Text>
            {file && (
              <Paper withBorder radius="md" p="md">
                <Group justify="space-between" wrap="nowrap">
                  <Group gap="md" wrap="nowrap" style={{ minWidth: 0 }}>
                    <ThemeIcon size={42} radius="md" color="primary" variant="light">
                      <IconFileSpreadsheet size={22} />
                    </ThemeIcon>
                    <Stack gap={2} style={{ minWidth: 0 }}>
                      <Text fw={600} size="sm" truncate>
                        {file.name}
                      </Text>
                      {previewMutation.isPending ? (
                        <Text size="xs" c="dimmed">
                          {t('readingFile')}
                        </Text>
                      ) : preview ? (
                        <Text size="xs" c={preview.invalidRows ? 'red.7' : 'teal.7'}>
                          {t('fileRead', { rows: preview.totalRows })}
                        </Text>
                      ) : (
                        <Text size="xs" c="dimmed">
                          {t('fileSize', { size: (file.size / 1024).toFixed(0) })}
                        </Text>
                      )}
                    </Stack>
                  </Group>
                  <Tooltip label={t('removeFile')} withArrow>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      onClick={removeFile}
                      disabled={commit.isPending}
                      aria-label={t('removeFile')}
                    >
                      <IconTrash size={18} />
                    </ActionIcon>
                  </Tooltip>
                </Group>
              </Paper>
            )}
            <Dropzone
              onDrop={(files) => {
                const selected = files[0];
                if (selected) runPreview(selected);
              }}
              onReject={(files) => {
                const selected = files[0]?.file;
                if (selected) {
                  const problem = assetImportFileError(selected);
                  setError(problem === 'size' ? t('fileTooLarge') : t('fileType'));
                }
              }}
              maxSize={ASSET_IMPORT_LIMITS.maxBytes}
              accept={{
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
                'text/csv': ['.csv'],
                'application/vnd.ms-excel': ['.csv'],
                'application/octet-stream': ['.xlsx', '.csv'],
              }}
              disabled={!canCreate || commit.isPending}
              className={classes.dropzone}
              radius="md"
            >
              <Group
                justify="center"
                gap="md"
                mih={96}
                wrap="nowrap"
                style={{ pointerEvents: 'none' }}
              >
                <Dropzone.Accept>
                  <IconUpload size={26} color="var(--mantine-color-primary-6)" />
                </Dropzone.Accept>
                <Dropzone.Reject>
                  <IconAlertCircle size={26} color="var(--mantine-color-red-6)" />
                </Dropzone.Reject>
                <Dropzone.Idle>
                  <IconUpload size={26} color="var(--mantine-color-gray-6)" />
                </Dropzone.Idle>
                <Stack gap={3}>
                  <Text size="sm" ta="center" fw={600}>
                    {file ? t('replaceFile') : t('dropFile')}
                  </Text>
                  <Text size="xs" c="dimmed" ta="center">
                    {t('fileTypes')}
                  </Text>
                </Stack>
              </Group>
            </Dropzone>
          </Stack>

          {error && (
            <Alert color="red" icon={<IconAlertCircle size={18} />} title={t('errorTitle')}>
              <Stack gap={4}>
                <Text size="sm">{error}</Text>
                {details.map((item) => (
                  <Text key={item} size="xs">
                    {item}
                  </Text>
                ))}
              </Stack>
            </Alert>
          )}

          {result && (
            <Alert color="teal" icon={<IconCheck size={18} />} title={t('successTitle')}>
              {t('successBody', { count: result.imported })}
            </Alert>
          )}

          {preview && !result && <AssetImportPreviewPanel preview={preview} />}
        </Stack>
      </Box>
      <Divider />
      <Group justify="flex-end" px={{ base: 'md', sm: 'xl' }} py="md">
        <Button variant="default" onClick={close} disabled={commit.isPending}>
          {result ? t('close') : t('cancel')}
        </Button>
        {!result && (
          <Button
            color="primary"
            onClick={() => runCommit()}
            loading={commit.isPending}
            disabled={
              !file ||
              !preview?.canImport ||
              !preview.previewToken ||
              !canCreate ||
              previewMutation.isPending
            }
          >
            {t('save', { count: preview?.validRows ?? 0 })}
          </Button>
        )}
      </Group>
    </Modal>
  );
};
