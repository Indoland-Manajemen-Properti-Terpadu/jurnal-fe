import { ActionIcon, Anchor, Group, Stack, Text } from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { notifications } from '@mantine/notifications';
import { IconCloudUpload, IconPaperclip, IconTrash } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Attachment } from '@/module/purchases/domain/purchaseCommon';

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
};

interface PaymentRequestProformaFilesProps {
  attachments: Attachment[];
  files: File[];
  onChange: (files: File[]) => void;
  error?: string;
  required?: boolean;
  titleKey?: string;
  hintKey?: string;
  removeLabelKey?: string;
}

/** Supporting files are included on create or uploaded to an existing draft before submission. */
export const PaymentRequestProformaFiles = ({
  attachments,
  files,
  onChange,
  error,
  required = false,
  titleKey = 'paymentRequests.form.supportingFilesTitle',
  hintKey = 'paymentRequests.form.supportingFilesHint',
  removeLabelKey = 'paymentRequests.form.removeProforma',
}: Readonly<PaymentRequestProformaFilesProps>) => {
  const { t } = useTranslation('purchases');

  const addFiles = (selected: File[]) => {
    const unique = selected.filter(
      (file) =>
        !attachments.some((attachment) => attachment.name === file.name) &&
        !files.some((item) => item.name === file.name)
    );
    if (attachments.length + files.length + unique.length > MAX_FILES) {
      notifications.show({
        color: 'orange',
        message: t('attachments.tooMany', { max: MAX_FILES }),
      });
      return;
    }
    if (unique.some((file) => file.size > MAX_BYTES)) {
      notifications.show({ color: 'orange', message: t('attachments.tooLarge') });
      return;
    }
    onChange([...files, ...unique]);
  };

  return (
    <Stack gap="xs">
      <div>
        <Group gap={6} mb={4}>
          <Text size="sm" fw={600}>
            {t(titleKey)}
            {required && (
              <Text span c="red.7" fw={700} aria-hidden="true">
                {' *'}
              </Text>
            )}
          </Text>
        </Group>
        <Text size="xs" c="dimmed">
          {t(hintKey)}
        </Text>
      </div>

      {attachments.map((attachment) => (
        <Group key={attachment.id} gap="xs" wrap="nowrap">
          <IconPaperclip size={14} />
          <Anchor href={attachment.url} target="_blank" rel="noreferrer" size="sm" truncate>
            {attachment.name}
          </Anchor>
        </Group>
      ))}

      {files.map((file) => (
        <Group key={`${file.name}-${file.lastModified}`} justify="space-between" wrap="nowrap">
          <Text size="sm" truncate>
            {file.name}
          </Text>
          <ActionIcon
            aria-label={t(removeLabelKey, { name: file.name })}
            variant="subtle"
            color="red"
            onClick={() => onChange(files.filter((item) => item !== file))}
          >
            <IconTrash size={16} />
          </ActionIcon>
        </Group>
      ))}

      <Dropzone
        accept={ACCEPTED_FILE_TYPES}
        maxSize={MAX_BYTES}
        disabled={attachments.length + files.length >= MAX_FILES}
        onDrop={addFiles}
        onReject={(rejections) => {
          const tooLarge = rejections.some((rejection) =>
            rejection.errors.some((issue) => issue.code === 'file-too-large')
          );
          notifications.show({
            color: 'orange',
            message: tooLarge ? t('attachments.tooLarge') : t('attachments.invalidType'),
          });
        }}
      >
        <Group justify="center" gap="sm" mih={84} style={{ pointerEvents: 'none' }}>
          <IconCloudUpload size={24} />
          <Stack gap={2} align="center">
            <Text size="sm" c="dimmed">
              {t('paymentRequests.form.dropFilesTitle')}
            </Text>
            <Text size="xs" c="dimmed">
              {t('paymentRequests.form.dropFilesDescription')}
            </Text>
          </Stack>
        </Group>
      </Dropzone>
      {error && (
        <Text size="xs" c="red" role="alert">
          {error}
        </Text>
      )}
    </Stack>
  );
};
