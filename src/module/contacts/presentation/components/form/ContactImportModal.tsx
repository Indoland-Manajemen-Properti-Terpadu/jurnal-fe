import { MasterImportModal } from '@/components/ui/MasterImport/MasterImportModal';
import { useTranslation } from '@/i18n';
import { useContactImport } from '@/module/contacts/presentation/hooks/useContactQueries';
import { CONTACTS_MENU_ID, useMenuRight } from '@/module/profile';
import { useContactImportColumns } from './useContactImportColumns';

type ContactImportModalProps = {
  opened: boolean;
  onClose: () => void;
};

/** Contact-specific adapter for the shared preview-and-commit import dialog. */
export function ContactImportModal({ opened, onClose }: Readonly<ContactImportModalProps>) {
  const { t } = useTranslation('contacts');
  const { t: commonT, currentLanguage } = useTranslation('common');
  const canCreate = useMenuRight(CONTACTS_MENU_ID, 'create');
  const canRead = useMenuRight(CONTACTS_MENU_ID, 'read');
  const importActions = useContactImport();
  const summaryColumns = useContactImportColumns();
  const entity = currentLanguage === 'id' ? 'kontak' : 'contact';

  return (
    <MasterImportModal
      opened={opened}
      onClose={onClose}
      importTitle={t('import.title')}
      saveLabel={commonT('masterImport.saveEntity', { entity })}
      saveCountLabel={(count) => commonT('masterImport.saveCount', { count, entity })}
      summaryColumns={summaryColumns}
      canCreate={canCreate}
      canRead={canRead}
      {...importActions}
    />
  );
}

export default ContactImportModal;
