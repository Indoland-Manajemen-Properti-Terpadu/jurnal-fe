import { Button, Menu, Text } from '@mantine/core';
import {
  IconChevronDown,
  IconDownload,
  IconFileSpreadsheet,
  IconFileTypePdf,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { JournalDocumentFormat } from '../../infrastructure/journalEntryApi';

interface Props {
  disabled: boolean;
  loading: boolean;
  onExport: (format: JournalDocumentFormat) => void;
  filtered?: boolean;
  size?: 'sm' | 'md';
}

export const JournalDocumentExportMenu = ({
  disabled,
  loading,
  onExport,
  filtered,
  size,
}: Props) => {
  const { t } = useTranslation('journalEntries');
  return (
    <Menu position="bottom-end" withinPortal shadow="md" radius="md">
      <Menu.Target>
        <Button
          variant="default"
          size={size}
          leftSection={<IconDownload size={16} />}
          rightSection={<IconChevronDown size={16} />}
          loading={loading}
          disabled={disabled}
        >
          {t('export.label')}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {filtered && (
          <Text size="xs" c="dimmed" px="sm" py="xs">
            {t('export.filtered')}
          </Text>
        )}
        <Menu.Item leftSection={<IconFileTypePdf size={16} />} onClick={() => onExport('pdf')}>
          {t('export.pdf')}
        </Menu.Item>
        <Menu.Item leftSection={<IconFileSpreadsheet size={16} />} onClick={() => onExport('xlsx')}>
          {t('export.xlsx')}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
};
