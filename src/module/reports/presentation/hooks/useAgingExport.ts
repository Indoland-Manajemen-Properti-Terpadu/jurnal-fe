import { useEffect, useRef } from 'react';
import { notifications } from '@mantine/notifications';
import { useMutation } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import type { AgingExportFormat, AgingKind } from '@/module/reports/domain/agingReport.types';
import { agingReportApi } from '@/module/reports/infrastructure/agingReportApi';
import { saveBlob } from '@/module/reports/infrastructure/saveBlob';

/** From this many invoices a file is made in the background, so the user does not wait on the page. */
const BACKGROUND_FROM_INVOICES = 500;

const showError = (error: Error) => {
  notifications.show({ color: 'red', message: error.message });
};

/**
 * Print and export of the aging report. A large report is prepared on the server; its notification links back to this
 * page with `?export=<id>`, which downloads the file.
 */
export function useAgingExport(kind: AgingKind, asOf: string, invoiceCount: number) {
  const { t } = useTranslation('reports');
  const [searchParams, setSearchParams] = useSearchParams();
  const printWindow = useRef<Window | null>(null);

  const exportMutation = useMutation({
    mutationFn: async (format: AgingExportFormat) => {
      if (invoiceCount >= BACKGROUND_FROM_INVOICES) {
        await agingReportApi.startExport({ kind, asOf }, format);
        notifications.show({ message: t('aging.exportStarted') });
        return;
      }
      const { blob, filename } = await agingReportApi.getFile({ kind, asOf }, format);
      saveBlob(blob, filename);
    },
    onError: showError,
  });

  const printMutation = useMutation({
    mutationFn: () => agingReportApi.getFile({ kind, asOf }, 'print'),
    onSuccess: ({ blob, filename }) => {
      if (!printWindow.current) {
        saveBlob(blob, filename);
        return;
      }
      const url = URL.createObjectURL(blob);
      printWindow.current.location.href = url;
      printWindow.current = null;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
    onError: (error: Error) => {
      printWindow.current?.close();
      printWindow.current = null;
      showError(error);
    },
  });

  const readyExport = searchParams.get('export');
  const downloaded = useRef<string | null>(null);
  useEffect(() => {
    if (!readyExport) {
      downloaded.current = null;
      return;
    }
    if (downloaded.current === readyExport) return;
    downloaded.current = readyExport;
    agingReportApi
      .getExportFile(kind, readyExport)
      .then(({ blob, filename }) => saveBlob(blob, filename))
      .catch(showError);
    setSearchParams(
      (previous) => {
        previous.delete('export');
        return previous;
      },
      { replace: true }
    );
  }, [kind, readyExport, setSearchParams]);

  return {
    isPending: exportMutation.isPending || printMutation.isPending,
    isExporting: exportMutation.isPending,
    exportFile: exportMutation.mutate,
    print: () => {
      // Opened during the click: a browser blocks a window that opens after the request.
      printWindow.current = window.open('', '_blank');
      if (printWindow.current) printWindow.current.opener = null;
      printMutation.mutate();
    },
  };
}
