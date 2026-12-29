import { useState } from 'react';
import { notifications } from '@mantine/notifications';
import { useTranslation } from '@/i18n';
import {
  exportAccountJournals,
  exportJournalDetail,
  JournalExportError,
  type AccountJournalExportFilters,
  type JournalDocumentFormat,
} from '../../infrastructure/journalEntryApi';

const saveFile = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

export const useJournalDocumentExport = () => {
  const { t } = useTranslation('journalEntries');
  const [isExporting, setIsExporting] = useState(false);

  const download = async (
    request: () => Promise<{ blob: Blob; filename: string }>
  ): Promise<void> => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const { blob, filename } = await request();
      saveFile(blob, filename);
    } catch (error) {
      notifications.show({
        color: error instanceof JournalExportError && error.status === 400 ? 'orange' : 'red',
        message: error instanceof Error ? error.message : t('export.failed'),
      });
    } finally {
      setIsExporting(false);
    }
  };

  return {
    isExporting,
    exportDetail: (id: string, format: JournalDocumentFormat) =>
      download(() => exportJournalDetail(id, format, t('export.failed'))),
    exportAccount: (
      id: string,
      format: JournalDocumentFormat,
      filters: AccountJournalExportFilters
    ) => download(() => exportAccountJournals(id, format, filters, t('export.failed'))),
  };
};
