import type { Dispatch, SetStateAction } from 'react';
import {
  ActionIcon,
  Button,
  Group,
  Input,
  Loader,
  Stack,
  TagsInput,
  Text,
  Textarea,
} from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { notifications } from '@mantine/notifications';
import { IconCloudUpload, IconPaperclip, IconTag, IconX } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Expense, ExpenseTag } from '@/module/costs/domain/expense';
import ExpenseFormSectionCard from './ExpenseFormSectionCard';

interface ExpenseProofSectionProps {
  current?: Expense;
  files: File[];
  setFiles: Dispatch<SetStateAction<File[]>>;
  reservedFileCount: number;
  memo: string;
  onMemoChange: (memo: string) => void;
  tagOptions: ExpenseTag[];
  tagNames: string[];
  tagLoading: boolean;
  tagCreating: boolean;
  tagLoadFailed: boolean;
  onTagsChange: (names: string[]) => void;
  onRetryTags: () => void;
}

const ACCEPTED_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
};

export default function ExpenseProofSection({
  current,
  files,
  setFiles,
  reservedFileCount,
  memo,
  onMemoChange,
  tagOptions,
  tagNames,
  tagLoading,
  tagCreating,
  tagLoadFailed,
  onTagsChange,
  onRetryTags,
}: Readonly<ExpenseProofSectionProps>) {
  const { t } = useTranslation('costs');
  const existingFileCount = current?.attachments.length ?? 0;
  const fileLimit = Math.max(0, 5 - existingFileCount - reservedFileCount);

  return (
    <ExpenseFormSectionCard
      icon={IconPaperclip}
      title={t('form.proofTitle')}
      description={t('form.proofHint')}
    >
      {existingFileCount > 0 && (
        <Stack gap={4} mb="sm">
          {current?.attachments.map((file) => (
            <Text
              key={file.id}
              size="sm"
              component="a"
              href={file.url}
              target="_blank"
              rel="noreferrer"
            >
              {file.name}
            </Text>
          ))}
        </Stack>
      )}
      <Input.Label required mb={6}>
        {t('form.proofLabel')}
      </Input.Label>
      <Dropzone
        accept={ACCEPTED_FILE_TYPES}
        maxSize={5 * 1024 * 1024}
        maxFiles={Math.max(1, fileLimit)}
        disabled={fileLimit === 0}
        mih={116}
        p="md"
        style={{
          border: '1px dashed var(--mantine-color-gray-4)',
          borderRadius: 'var(--mantine-radius-sm)',
          backgroundColor: 'var(--mantine-color-gray-0)',
        }}
        onDrop={(acceptedFiles) => {
          if (acceptedFiles.length > fileLimit - files.length) {
            notifications.show({ color: 'orange', message: t('form.fileCountExceeded') });
          }
          setFiles((currentFiles) => [...currentFiles, ...acceptedFiles].slice(0, fileLimit));
        }}
        onReject={(rejectedFiles) => {
          const codes = rejectedFiles.flatMap((rejection) =>
            rejection.errors.map((error) => error.code)
          );
          const message = codes.includes('file-invalid-type')
            ? t('form.fileTypeUnsupported')
            : codes.includes('file-too-large')
              ? t('form.fileTooLarge')
              : t('form.fileCountExceeded');
          notifications.show({ color: 'red', message });
        }}
      >
        <Stack align="center" justify="center" gap={6} mih={82} style={{ pointerEvents: 'none' }}>
          <IconCloudUpload size={22} color="var(--mantine-color-dimmed)" />
          <Text size="sm" fw={600} ta="center">
            {t('form.chooseFiles')}
          </Text>
          <Text size="xs" c="dimmed" ta="center">
            {t('form.fileTypes')}
          </Text>
        </Stack>
      </Dropzone>
      {files.length > 0 && (
        <Stack gap="xs" mt="sm">
          {files.map((file, index) => (
            <Group key={`${file.name}-${file.lastModified}`} justify="space-between" wrap="nowrap">
              <Group gap="xs" wrap="nowrap">
                <IconPaperclip size={16} />
                <Text size="sm" truncate>
                  {file.name}
                </Text>
              </Group>
              <ActionIcon
                variant="subtle"
                color="gray"
                aria-label={t('form.removeFile')}
                onClick={() =>
                  setFiles((currentFiles) => currentFiles.filter((_, i) => i !== index))
                }
              >
                <IconX size={16} />
              </ActionIcon>
            </Group>
          ))}
        </Stack>
      )}
      <Textarea
        label={t('form.note')}
        minRows={3}
        value={memo}
        onChange={(event) => onMemoChange(event.currentTarget.value)}
        mt="md"
      />
      <TagsInput
        label={t('form.tag')}
        placeholder={t('form.tagPlaceholder')}
        description={t('form.tagHint')}
        leftSection={<IconTag size={16} color="var(--mantine-color-dimmed)" />}
        rightSection={tagLoading || tagCreating ? <Loader size="xs" /> : undefined}
        rightSectionPointerEvents="none"
        data={tagOptions.map((tag) => tag.name)}
        value={tagNames}
        onChange={onTagsChange}
        disabled={tagLoading || tagCreating || tagLoadFailed}
        maxTags={20}
        maxLength={100}
        splitChars={['Enter']}
        mt="md"
      />
      {tagLoadFailed && (
        <Group justify="space-between" align="center" mt="xs">
          <Text size="xs" c="red">
            {t('form.tagLoadFailed')}
          </Text>
          <Button size="xs" variant="subtle" onClick={onRetryTags}>
            {t('form.tagRetry')}
          </Button>
        </Group>
      )}
    </ExpenseFormSectionCard>
  );
}
