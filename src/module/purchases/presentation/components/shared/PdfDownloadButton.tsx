import { useState } from 'react';
import { Button } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconPrinter } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { saveBlob } from '@/module/purchases/presentation/components/shared/saveBlob';

export const PdfDownloadButton = ({
  label,
  fileName,
  download,
}: Readonly<{
  label: string;
  fileName: string;
  download: () => Promise<Blob>;
}>) => {
  const { t } = useTranslation('purchases');
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    setLoading(true);
    try {
      saveBlob(await download(), fileName);
    } catch {
      notifications.show({ color: 'orange', message: t('payments.detail.printFailed') });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="default"
      radius="md"
      leftSection={<IconPrinter size={16} />}
      loading={loading}
      onClick={handleDownload}
    >
      {label}
    </Button>
  );
};
