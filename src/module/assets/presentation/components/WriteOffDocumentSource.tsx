import { useEffect, useMemo, useState } from 'react';
import {
  ActionIcon,
  Anchor,
  Box,
  Checkbox,
  Group,
  Radio,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { Dropzone, type FileRejection } from '@mantine/dropzone';
import {
  IconCircleCheck,
  IconFileDescription,
  IconFileTypePdf,
  IconInfoCircle,
  IconTrash,
  IconUpload,
  IconX,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { WriteOffDraft } from '@/module/assets/domain/writeOff';
import { WRITE_OFF_LIMITS } from '@/module/assets/domain/writeOffRules';
import classes from '@/module/assets/presentation/components/WriteOffForm.module.css';

type Props = {
  draft: WriteOffDraft;
  set: <K extends keyof WriteOffDraft>(key: K, value: WriteOffDraft[K]) => void;
  errors: Partial<Record<'documentFile' | 'uploadedDocumentConfirmed', string>>;
};

export function WriteOffDocumentSource({ draft, set, errors }: Readonly<Props>) {
  const { t } = useTranslation('assetWriteOffs');
  const [fileProblem, setFileProblem] = useState<string | null>(null);
  const previewUrl = useMemo(
    () => (draft.documentFile ? URL.createObjectURL(draft.documentFile) : null),
    [draft.documentFile]
  );
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );
  const selectFile = (files: File[]) => {
    if (files.length !== 1) {
      setFileProblem(t('errDocumentSingle'));
      return;
    }
    setFileProblem(null);
    set('documentFile', files[0]);
  };
  const rejectFile = (rejections: FileRejection[]) => {
    const file = rejections[0]?.file;
    setFileProblem(
      rejections.length > 1
        ? t('errDocumentSingle')
        : file?.size > WRITE_OFF_LIMITS.maxDocumentBytes
          ? t('errDocumentSize')
          : t('errDocumentType')
    );
  };
  const fileType =
    draft.documentFile?.type === 'application/pdf'
      ? 'PDF'
      : draft.documentFile?.type === 'image/jpeg'
        ? 'JPG'
        : 'PNG';

  return (
    <Stack gap="md">
      <Radio.Group
        value={draft.documentSource}
        onChange={(value) => set('documentSource', value as WriteOffDraft['documentSource'])}
      >
        <Group gap={0} className={classes.documentModeTabs} wrap="nowrap">
          <Radio.Card
            value="GENERATED"
            aria-label={t('sourceGenerated')}
            className={classes.documentModeTab}
          >
            <Group gap="xs" justify="center" wrap="nowrap">
              <IconFileTypePdf size={16} />
              <Text size="sm" fw={600}>
                {t('sourceGenerated')}
              </Text>
            </Group>
          </Radio.Card>
          <Radio.Card
            value="UPLOADED"
            aria-label={t('sourceUploaded')}
            className={classes.documentModeTab}
          >
            <Group gap="xs" justify="center" wrap="nowrap">
              <IconUpload size={16} />
              <Text size="sm" fw={600}>
                {t('sourceUploaded')}
              </Text>
            </Group>
          </Radio.Card>
        </Group>
      </Radio.Group>
      {draft.documentSource === 'UPLOADED' && (
        <Stack gap="lg">
          <Group className={classes.documentInfo} align="flex-start" gap="xs" wrap="nowrap">
            <IconInfoCircle size={17} />
            <Box>
              <Text size="xs" fw={700}>
                {t('documentInfoTitle')}
              </Text>
              <Text size="xs">{t('documentInfoBody')}</Text>
            </Box>
          </Group>
          <Stack gap="sm">
            <Text size="sm" fw={600}>
              {t('documentFileLabel')}{' '}
              <Text component="span" c="red">
                *
              </Text>
            </Text>
            {draft.documentFile && previewUrl && (
              <Group className={classes.documentFileCard} justify="space-between" wrap="nowrap">
                <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                  <Box className={classes.documentFileIcon}>
                    <IconFileDescription size={21} />
                  </Box>
                  <Box style={{ minWidth: 0 }}>
                    <Anchor
                      href={previewUrl}
                      target="_blank"
                      rel="noreferrer"
                      fw={600}
                      size="sm"
                      lineClamp={1}
                      title={draft.documentFile.name}
                    >
                      {draft.documentFile.name}
                    </Anchor>
                    <Group gap={4} wrap="nowrap" c="teal.7">
                      <IconCircleCheck size={12} />
                      <Text size="xs">{t('documentReady', { type: fileType })}</Text>
                    </Group>
                  </Box>
                </Group>
                <Tooltip label={t('removeFile', { name: draft.documentFile.name })} withArrow>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    aria-label={t('removeFile', { name: draft.documentFile.name })}
                    onClick={() => {
                      setFileProblem(null);
                      set('documentFile', null);
                    }}
                  >
                    <IconTrash size={17} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            )}
            <Dropzone
              aria-label={t('documentFileLabel')}
              onDrop={selectFile}
              onReject={rejectFile}
              accept={[...WRITE_OFF_LIMITS.evidenceMime]}
              maxSize={WRITE_OFF_LIMITS.maxDocumentBytes}
              maxFiles={1}
              radius="md"
              className={classes.documentReplaceDropzone}
              data-error={Boolean(fileProblem || errors.documentFile) || undefined}
            >
              <Stack
                align="center"
                justify="center"
                gap={4}
                mih={draft.documentFile ? 48 : 80}
                style={{ pointerEvents: 'none' }}
              >
                {!draft.documentFile && (
                  <IconUpload size={22} color="var(--mantine-color-primary-6)" />
                )}
                <Dropzone.Reject>
                  <IconX size={20} color="var(--mantine-color-red-6)" />
                </Dropzone.Reject>
                <Text size="sm" fw={600} c="primary.8">
                  {t(draft.documentFile ? 'documentReplace' : 'documentChoose')}
                </Text>
                {!draft.documentFile && (
                  <Text size="xs" c="dimmed">
                    {t('documentDropHint')}
                  </Text>
                )}
              </Stack>
            </Dropzone>
            {(fileProblem || errors.documentFile) && (
              <Text size="xs" c="red.7" role="alert">
                {fileProblem ?? t(errors.documentFile!)}
              </Text>
            )}
          </Stack>
          <TextInput
            label={t('companyDocumentNumberLabel')}
            description={t('companyDocumentNumberHint')}
            placeholder={t('companyDocumentNumberPlaceholder')}
            maxLength={100}
            value={draft.companyDocumentNumber}
            onChange={(event) => set('companyDocumentNumber', event.currentTarget.value)}
          />
          <Checkbox
            label={
              <Box>
                <Text size="sm">{t('uploadedDocumentConfirmLabel')}</Text>
                <Text size="xs" c="dimmed" mt={4}>
                  {t('uploadedDocumentApprovalHint')}
                </Text>
              </Box>
            }
            checked={draft.uploadedDocumentConfirmed}
            onChange={(event) => set('uploadedDocumentConfirmed', event.currentTarget.checked)}
            error={errors.uploadedDocumentConfirmed && t(errors.uploadedDocumentConfirmed)}
          />
        </Stack>
      )}
    </Stack>
  );
}
