import { ActionIcon, Group, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconDownload, IconEye, IconFileText, IconPaperclip, IconShare } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { useTranslation } from '@/i18n';
import type { Expense } from '@/module/costs/domain/expense';
import ExpenseInfoCard from './ExpenseInfoCard';

export default function ExpenseProofPanel({ expense }: Readonly<{ expense: Expense }>) {
  const { t } = useTranslation('costs');

  const shareFile = async (name: string, url: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title: name, url });
        return;
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        return;
      }
      notifications.show({ color: 'red', message: t('detail.shareFailed') });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      notifications.show({ color: 'red', message: t('detail.shareFailed') });
    }
  };

  return (
    <ExpenseInfoCard
      title={t('detail.attachments')}
      description={t('detail.attachmentsDescription')}
      icon={IconPaperclip}
    >
      {expense.attachments.length ? (
        <Stack gap="xs">
          {expense.attachments.map((file) => (
            <Group
              key={file.id}
              justify="space-between"
              wrap="wrap"
              p="sm"
              style={{ border: '1px solid var(--mantine-color-default-border)', borderRadius: 8 }}
            >
              <Group gap="sm" wrap="nowrap" miw={0}>
                <ThemeIcon size={40} variant="light" color="primary" radius="md">
                  <IconFileText size={20} />
                </ThemeIcon>
                <div style={{ minWidth: 0 }}>
                  <Text size="sm" fw={600} truncate>
                    {file.name}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {file.mimeType.split('/')[1]?.toUpperCase() ||
                      file.name.split('.').pop()?.toUpperCase() ||
                      t('detail.attachmentFile')}
                  </Text>
                </div>
              </Group>
              <Group gap="xs" wrap="nowrap">
                <ActionIcon
                  component="a"
                  href={file.url}
                  target="_blank"
                  rel="noreferrer"
                  variant="default"
                  size="lg"
                  aria-label={`${t('detail.previewFile')}: ${file.name}`}
                >
                  <IconEye size={18} />
                </ActionIcon>
                <ActionIcon
                  component="a"
                  href={file.url}
                  download={file.name}
                  variant="default"
                  size="lg"
                  aria-label={`${t('detail.downloadFile')}: ${file.name}`}
                >
                  <IconDownload size={18} />
                </ActionIcon>
                <ActionIcon
                  variant="default"
                  size="lg"
                  aria-label={`${t('detail.shareFile')}: ${file.name}`}
                  onClick={() => shareFile(file.name, file.url)}
                >
                  <IconShare size={18} />
                </ActionIcon>
              </Group>
            </Group>
          ))}
        </Stack>
      ) : (
        <Text size="sm" c="dimmed">
          {t('detail.emptyAttachments')}
        </Text>
      )}
    </ExpenseInfoCard>
  );
}
