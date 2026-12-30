import { Group, Stack, Text, rem, ActionIcon, Box, Input } from '@mantine/core';
import { IconUpload, IconX, IconTrash, IconFileText } from '@tabler/icons-react';
import {
  Dropzone,
  DropzoneProps,
  FileRejection,
  FileWithPath,
  MIME_TYPES,
} from '@mantine/dropzone';
import { textStyles, themeColors } from '@/theme';
import { CloudArrowUpIcon } from '@phosphor-icons/react';
import { useId } from 'react';

interface DropzoneComponentProps extends Partial<DropzoneProps> {
  title?: string;
  required?: boolean;
  maxSize?: number;
  accept?: DropzoneProps['accept'];
  onReject?: (files: FileRejection[]) => void;
  handleDrop?: (files: FileWithPath[]) => void;
  description?: React.ReactNode;
  subDescription?: React.ReactNode;
  idleIcon?: React.ReactNode;
  uploadedTitle?: string;
  replaceDescription?: React.ReactNode;
  compactWhenFiles?: boolean;
  showUploadedFiles?: boolean;
  /** Files already chosen by the parent; the list under the drop area shows them. */
  files?: File[];
  /** Optional content shown under a file name instead of the default upload progress. */
  fileDescription?: (file: File) => React.ReactNode;
  fileCardBackground?: string;
  fileNameWeight?: number;
  removeColor?: string;
  /** Keeps the chosen file in place, e.g. while it is being submitted. */
  removeDisabled?: boolean;
  onRemoveFile?: (fileName: string) => void;
}

const CustomDropzone: React.FC<DropzoneComponentProps> = ({
  title = 'ss',
  required = false,
  maxSize = 5 * 1024 ** 2,
  accept = [MIME_TYPES.csv],
  onReject,
  handleDrop,
  description = 'Attach csv file, the file should not exceed 5mb',
  subDescription,
  idleIcon,
  uploadedTitle = 'File Terunggah',
  replaceDescription,
  compactWhenFiles = false,
  showUploadedFiles = true,
  files = [],
  fileDescription,
  fileCardBackground = themeColors.slate[0],
  fileNameWeight = 500,
  removeColor = 'gray',
  removeDisabled = false,
  onRemoveFile,
  ...props
}) => {
  const hasFiles = showUploadedFiles && files.length > 0;
  const compact = compactWhenFiles && hasFiles;
  const subDescriptionId = useId();
  const describedBy = [
    props['aria-describedby'],
    subDescription && !compact ? subDescriptionId : undefined,
  ]
    .filter(Boolean)
    .join(' ');

  const fileList = hasFiles ? (
    <Stack gap="xs" mt={compact ? 0 : 'sm'}>
      {!compact && (
        <Text style={textStyles.label} c={themeColors.black[0]}>
          {uploadedTitle}
        </Text>
      )}
      {files.map((file) => (
        <Box
          key={file.name}
          p="md"
          bg={fileCardBackground}
          style={{ borderRadius: 8, border: `1px solid ${themeColors.slate[2]}` }}
        >
          <Group justify="space-between" wrap="nowrap">
            <Group gap="sm" wrap="nowrap">
              <Box
                bg={themeColors.blue[0]}
                p={8}
                style={{
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <IconFileText size={20} color={themeColors.blue[6]} />
              </Box>
              <Stack gap={2}>
                <Text size="sm" fw={fileNameWeight} c={themeColors.black[9]}>
                  {file.name}
                </Text>
                {fileDescription ? (
                  <Box>{fileDescription(file)}</Box>
                ) : (
                  <Text size="10px" c={themeColors.gray[5]}>
                    {(file.size / 1024 / 1024).toFixed(0)} mb | 100% • Complete
                  </Text>
                )}
              </Stack>
            </Group>
            <ActionIcon
              variant="subtle"
              color={removeColor}
              disabled={removeDisabled}
              onClick={() => onRemoveFile?.(file.name)}
              aria-label={`Hapus ${file.name}`}
            >
              <IconTrash size={18} />
            </ActionIcon>
          </Group>
        </Box>
      ))}
    </Stack>
  ) : null;

  return (
    <Stack gap="xs">
      <Input.Label required={required}>{title}</Input.Label>
      {compact && fileList}
      <Dropzone
        title={title}
        onDrop={(f) => handleDrop && handleDrop(f)}
        onReject={onReject}
        maxSize={maxSize}
        accept={accept}
        {...props}
        aria-describedby={describedBy || undefined}
        styles={(theme) => ({
          root: {
            border: `1px dashed ${theme.colors.dark[0]}`,
            borderRadius: theme.radius.md,
            padding: compact ? theme.spacing.sm : theme.spacing.md,
          },
        })}
      >
        {compact ? (
          <Text ta="center" py="xs" style={textStyles.label} c={themeColors.primary[5]}>
            {replaceDescription ?? description}
          </Text>
        ) : (
          <Stack align="center" p="md">
            <Dropzone.Accept>
              <IconUpload
                style={{ width: rem(52), height: rem(52), color: 'var(--mantine-color-blue-6)' }}
                stroke={1.5}
              />
            </Dropzone.Accept>
            <Dropzone.Reject>
              <IconX
                style={{ width: rem(52), height: rem(52), color: 'var(--mantine-color-red-6)' }}
                stroke={1.5}
              />
            </Dropzone.Reject>
            <Dropzone.Idle>
              {idleIcon ?? (
                <CloudArrowUpIcon
                  style={{ width: rem(52), height: rem(52) }}
                  color={themeColors.primary[5]}
                  weight="duotone"
                />
              )}
            </Dropzone.Idle>
            <Text style={textStyles.label} c={themeColors.black[9]}>
              {description}
            </Text>
            {subDescription && (
              <Text id={subDescriptionId} style={textStyles.label} c={themeColors.gray[5]}>
                {subDescription}
              </Text>
            )}
          </Stack>
        )}
      </Dropzone>
      {!compact && fileList}
    </Stack>
  );
};

export default CustomDropzone;
