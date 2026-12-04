import {
  ActionIcon,
  Badge,
  Box,
  Divider,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconDownload, IconEye, IconFileDescription, IconShare } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { WriteOffReport } from '@/module/assets/domain/writeOff';
import classes from '@/module/assets/presentation/components/WriteOffDetail.module.css';
import { useDownloadWriteOffPdf } from '@/module/assets/presentation/hooks/useWriteOffQueries';

export function WriteOffDocumentCard({ report }: Readonly<{ report: WriteOffReport }>) {
  const { t } = useTranslation('assetWriteOffs');
  const download = useDownloadWriteOffPdf();
  const file = report.sourceDocument;
  const fileType =
    file?.mimeType.split('/')[1]?.toUpperCase() ||
    file?.fileName.split('.').pop()?.toUpperCase() ||
    '';

  const share = async () => {
    if (!file?.url) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: file.fileName, url: file.url });
      } else {
        await navigator.clipboard.writeText(file.url);
        notifications.show({ color: 'teal', message: t('documentLinkCopied') });
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      notifications.show({ color: 'red', message: t('documentShareFailed') });
    }
  };

  return (
    <Paper
      withBorder
      radius="lg"
      bg="white"
      p={{ base: 'md', sm: 'lg' }}
      className={classes.documentCard}
    >
      <Group justify="space-between" gap="sm" wrap="wrap">
        <Group gap="sm" wrap="nowrap">
          <ThemeIcon size={38} radius="md" variant="light" color="primary">
            <IconFileDescription size={20} stroke={1.8} />
          </ThemeIcon>
          <Box>
            <Text size="xs" fw={700} tt="uppercase" c="primary.9">
              {t('sectionDocumentSource')}
            </Text>
            <Text size="xs" c="dimmed">
              {t('documentDetailSubtitle')}
            </Text>
          </Box>
        </Group>
        <Badge color="primary" variant="light" radius="sm" size="sm">
          {t('documentCompanyBadge')}
        </Badge>
      </Group>
      <Divider my="lg" />
      <Stack gap="lg">
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Box>
            <Text size="xs" c="primary.9" fw={600}>
              {t('documentProAppsNumber')}
            </Text>
            <Text size="sm" fw={700}>
              {report.number}
            </Text>
          </Box>
          <Box>
            <Text size="xs" c="primary.9" fw={600}>
              {t('companyDocumentNumberLabel')}
            </Text>
            <Text size="sm" fw={700}>
              {report.companyDocumentNumber || '—'}
            </Text>
          </Box>
        </SimpleGrid>
        <Divider />
        <Stack gap="xs">
          <Box>
            <Text size="sm" fw={700}>
              {t('documentPrimaryFile')}
            </Text>
            <Text size="xs" c="dimmed">
              {t('documentPrimaryFileSubtitle')}
            </Text>
          </Box>
          {file?.url ? (
            <Group className={classes.documentFile} justify="space-between" gap="sm" wrap="wrap">
              <Group gap="sm" wrap="nowrap" miw={0}>
                <ThemeIcon size={40} radius="md" variant="light" color="primary">
                  <IconFileDescription size={20} />
                </ThemeIcon>
                <Box miw={0}>
                  <Text size="sm" fw={700} truncate title={file.fileName}>
                    {file.fileName}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {fileType}
                  </Text>
                </Box>
              </Group>
              <Group gap={4} wrap="nowrap">
                <Tooltip label={t('documentViewFile', { name: file.fileName })}>
                  <ActionIcon
                    component="a"
                    href={file.url}
                    target="_blank"
                    rel="noreferrer"
                    variant="default"
                    size="lg"
                    aria-label={t('documentViewFile', { name: file.fileName })}
                  >
                    <IconEye size={18} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={t('documentDownloadFile', { name: file.fileName })}>
                  <ActionIcon
                    variant="default"
                    size="lg"
                    loading={download.isPending}
                    aria-label={t('documentDownloadFile', { name: file.fileName })}
                    onClick={() => download.mutate(report.id)}
                  >
                    <IconDownload size={18} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={t('documentShareFile', { name: file.fileName })}>
                  <ActionIcon
                    variant="default"
                    size="lg"
                    aria-label={t('documentShareFile', { name: file.fileName })}
                    onClick={share}
                  >
                    <IconShare size={18} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Group>
          ) : (
            <Text size="sm" c="dimmed">
              {t('documentNoFile')}
            </Text>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
