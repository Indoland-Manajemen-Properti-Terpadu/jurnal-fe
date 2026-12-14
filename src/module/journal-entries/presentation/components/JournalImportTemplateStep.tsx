import { Alert, Box, Button, Divider, Group, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconAlertCircle, IconDownload, IconInfoCircle } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';

interface JournalImportTemplateStepProps {
  onDownload: () => void;
  isDownloading: boolean;
  hasDownloadError: boolean;
  canRead: boolean;
  canCreate: boolean;
  isReady: boolean;
}

export const JournalImportTemplateStep = ({
  onDownload,
  isDownloading,
  hasDownloadError,
  canRead,
  canCreate,
  isReady,
}: JournalImportTemplateStepProps) => {
  const { t } = useTranslation('journalEntries');

  return (
    <Stack gap="md">
      <Box
        style={{
          border: '1px solid var(--jurnal-color-border-subtle)',
          borderRadius: 'var(--mantine-radius-lg)',
          overflow: 'hidden',
        }}
      >
        <Group justify="space-between" align="center" gap="xl" p={{ base: 'lg', sm: 'xl' }}>
          <Group gap="md" wrap="nowrap" style={{ minWidth: 0, flex: 1 }}>
            <ThemeIcon size={48} radius="md" color="primary" variant="light">
              <IconDownload size={24} />
            </ThemeIcon>
            <Stack gap={4} style={{ minWidth: 0 }}>
              <Text fw={700} fz="lg">
                {t('import.templateTitle')}
              </Text>
              <Text size="sm" c="dimmed">
                {t('import.templateIntro')}
              </Text>
            </Stack>
          </Group>
          <Button
            variant="default"
            leftSection={<IconDownload size={17} />}
            onClick={onDownload}
            loading={isDownloading}
            disabled={!canRead}
          >
            {t('import.template')}
          </Button>
        </Group>
        <Divider />
        <Box px={{ base: 'lg', sm: 'xl' }} py="md" bg="var(--jurnal-color-bg-subtle)">
          <Group gap="sm" wrap="nowrap" align="flex-start">
            <IconInfoCircle size={18} color="var(--jurnal-color-primary)" aria-hidden="true" />
            <Text size="sm" c="dimmed">
              {t('import.templateHint')}
            </Text>
          </Group>
        </Box>
      </Box>
      {hasDownloadError && (
        <Alert icon={<IconAlertCircle size={18} />} color="red">
          {t('import.templateError')}
        </Alert>
      )}
      {!canCreate && isReady && <Alert color="orange">{t('import.noAccess')}</Alert>}
    </Stack>
  );
};
