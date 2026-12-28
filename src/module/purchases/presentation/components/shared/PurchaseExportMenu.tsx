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
import type { PurchaseExportFormat } from '@/module/purchases/infrastructure/purchaseExportApi';
import { saveBlob } from '@/module/purchases/presentation/components/shared/saveBlob';

const formats = [
  { value: 'pdf', icon: IconFileTypePdf },
  { value: 'xlsx', icon: IconFileSpreadsheet },
  { value: 'csv', icon: IconFileTypeCsv },
] as const;

interface PurchaseExportMenuProps {
  fileName: string;
  download: (format: PurchaseExportFormat) => Promise<Blob>;
  disabled?: boolean;
  description?: string;
}

export function PurchaseExportMenu({
  fileName,
  download,
  disabled,
  description,
}: Readonly<PurchaseExportMenuProps>) {
  const { t } = useTranslation('purchases');
  const [loading, setLoading] = useState(false);

  const handleExport = async (format: PurchaseExportFormat) => {
    if (loading) return;
    setLoading(true);
    try {
      saveBlob(await download(format), `${fileName.replaceAll('/', '-')}.${format}`);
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
          radius="md"
          leftSection={<IconDownload size={16} />}
          rightSection={<IconChevronDown size={16} />}
          loading={loading}
          disabled={disabled}
        >
          {t('exportMenu.label')}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        {description && (
          <Text size="xs" c="dimmed" px="sm" py="xs">
            {description}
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
