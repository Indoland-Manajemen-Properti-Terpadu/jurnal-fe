import { useState } from 'react';
import { Button, Menu, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconChevronDown,
  IconDownload,
  IconFileSpreadsheet,
  IconFileTypeCsv,
  IconFileTypePdf,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { ExpenseExportFormat } from '@/module/costs/infrastructure/expenseExportApi';

const formats = [
  { value: 'pdf', icon: IconFileTypePdf },
  { value: 'xlsx', icon: IconFileSpreadsheet },
  { value: 'csv', icon: IconFileTypeCsv },
] as const;

interface ExpenseExportMenuProps {
  fileName: string;
  download: (format: ExpenseExportFormat) => Promise<Blob>;
  disabled?: boolean;
  count?: number;
}

export default function ExpenseExportMenu({
  fileName,
  download,
  disabled,
  count,
}: Readonly<ExpenseExportMenuProps>) {
  const { t } = useTranslation('costs');
  const [loading, setLoading] = useState(false);

  const handleExport = async (format: ExpenseExportFormat) => {
    if (loading) return;
    setLoading(true);
    try {
      const blob = await download(format);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${fileName.replaceAll('/', '-')}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      notifications.show({ color: 'orange', message: t('exportMenu.failed') });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Menu position="bottom-end" withinPortal shadow="md" radius="md">
      <Menu.Target>
        <Button
          variant="default"
          h={40}
          leftSection={<IconDownload size={16} />}
          rightSection={<IconChevronDown size={16} />}
          loading={loading}
          disabled={disabled}
        >
          {t('exportMenu.label')}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {count !== undefined && (
          <Text size="xs" c="dimmed" px="sm" py="xs">
            {t('exportMenu.count', { count })}
          </Text>
        )}
        {formats.map(({ value, icon: Icon }) => (
          <Menu.Item
            key={value}
            leftSection={<Icon size={16} />}
            onClick={() => handleExport(value)}
          >
            {t(`exportMenu.${value}`)}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  );
}
