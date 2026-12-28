import { useQueryClient } from '@tanstack/react-query';
import { MasterImportModal } from '@/components/ui/MasterImport/MasterImportModal';
import { useTranslation } from '@/i18n';
import { useMyGrants } from '@/module/user-management';
import { SALE_MENU } from '../../domain/saleMenu';
import {
  commitSaleImport,
  downloadSaleImportTemplate,
  previewSaleImport,
} from '../../infrastructure/saleImportApi';
import { saleKeys } from '../hooks/useSaleQueries';

type Props = { opened: boolean; onClose: () => void };

export function InvoiceImportModal({ opened, onClose }: Readonly<Props>) {
  const { t } = useTranslation('sales');
  const { can, isReady } = useMyGrants();
  const client = useQueryClient();
  return (
    <MasterImportModal
      opened={opened}
      onClose={onClose}
      importTitle={t('import.title')}
      subtitle={t('import.subtitle')}
      invoiceCountLabel={(count) => t('import.invoiceCount', { count })}
      saveLabel={t('import.save')}
      canCreate={!isReady || can(SALE_MENU.invoices, 'create')}
      canRead={!isReady || can(SALE_MENU.invoices, 'read')}
      downloadTemplate={downloadSaleImportTemplate}
      preview={previewSaleImport}
      commit={async (file, token) => {
        const result = await commitSaleImport(file, token);
        await client.invalidateQueries({ queryKey: saleKeys.all });
        return { imported: result.imported };
      }}
    />
  );
}
