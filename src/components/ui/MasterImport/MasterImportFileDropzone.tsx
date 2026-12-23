import { ActionIcon, Box, Group, Paper, Stack, Text, ThemeIcon } from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import type { FileRejection } from '@mantine/dropzone';
import { IconAlertCircle, IconFileSpreadsheet, IconTrash, IconUpload } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';

interface MasterImportFileDropzoneProps {
  file: File | null;
  rowCount?: number;
  maxFileSize: number;
  disabled: boolean;
  onDrop: (file: File | null) => void;
  onReject: (rejections: FileRejection[]) => void;
}

export function MasterImportFileDropzone({
  file,
  rowCount,
  maxFileSize,
  disabled,
  onDrop,
  onReject,
}: Readonly<MasterImportFileDropzoneProps>) {
  const { t } = useTranslation('common');

  return (
    <Box>
      <Text size="sm" fw={500} mb={8}>
        {t('masterImport.fileLabel')}{' '}
        <Text component="span" c="red" inherit>
          *
        </Text>
      </Text>
      {file && (
        <Paper withBorder radius="md" p="sm" mb="xs">
          <Group justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
              <ThemeIcon size={36} variant="light" color="primary" radius="md">
                <IconFileSpreadsheet size={18} />
              </ThemeIcon>
              <Box style={{ minWidth: 0 }}>
                <Text size="sm" fw={700} truncate>
                  {file.name}
                </Text>
                <Text size="xs" c="dimmed">
                  {file.name.toLowerCase().endsWith('.csv') ? 'CSV' : 'XLSX'}
                  {rowCount !== undefined
                    ? ` · ${t('masterImport.rowsRead', { count: rowCount })}`
                    : ''}
                </Text>
              </Box>
            </Group>
            <ActionIcon
              variant="subtle"
              color="red"
              aria-label={t('masterImport.removeFile')}
              disabled={disabled}
              onClick={() => onDrop(null)}
            >
              <IconTrash size={16} />
            </ActionIcon>
          </Group>
        </Paper>
      )}
      <Dropzone
        role="button"
        aria-label={`${t('masterImport.dropPrompt')} ${t('masterImport.chooseFile')} ${t('masterImport.fileDescription')}`}
        inputProps={{ 'aria-hidden': true }}
        accept={{
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
          'text/csv': ['.csv'],
        }}
        maxSize={maxFileSize}
        maxFiles={1}
        multiple={false}
        disabled={disabled}
        onDrop={(files) => onDrop(files[0] ?? null)}
        onReject={onReject}
        radius="md"
        p="md"
        style={{
          borderStyle: 'dashed',
          borderWidth: 1,
          borderColor: 'var(--mantine-color-gray-3)',
          background: file ? 'var(--mantine-color-gray-0)' : 'var(--mantine-color-white)',
        }}
      >
        <Stack align="center" gap={4} py={file ? 0 : 6} style={{ pointerEvents: 'none' }}>
          <Dropzone.Accept>
            <IconUpload size={22} color="var(--mantine-color-primary-6)" />
          </Dropzone.Accept>
          <Dropzone.Reject>
            <IconAlertCircle size={22} color="var(--mantine-color-red-6)" />
          </Dropzone.Reject>
          {!file && (
            <Dropzone.Idle>
              <IconUpload size={22} color="var(--mantine-color-gray-6)" />
            </Dropzone.Idle>
          )}
          <Text size="sm" fw={600} ta="center" c="dark.8">
            {file ? (
              <>
                {t('masterImport.replaceFile')}{' '}
                <Text component="span" c="primary" inherit>
                  {t('masterImport.chooseFile')}
                </Text>
              </>
            ) : (
              <>
                {t('masterImport.dropPrompt')}{' '}
                <Text component="span" c="primary" inherit>
                  {t('masterImport.chooseFile')}
                </Text>
              </>
            )}
          </Text>
          {!file && (
            <Text size="xs" c="dimmed" ta="center">
              {t('masterImport.fileDescription')}
            </Text>
          )}
        </Stack>
      </Dropzone>
    </Box>
  );
}
