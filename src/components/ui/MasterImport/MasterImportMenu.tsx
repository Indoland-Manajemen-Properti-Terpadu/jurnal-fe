import { useState } from 'react';
import { Button, Menu } from '@mantine/core';
import { IconChevronDown, IconDownload, IconPlus, IconUpload } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { MasterImportPreview } from '@/lib/http/masterImport';
import { MasterImportModal } from './MasterImportModal';
import type { MasterImportSummaryColumn } from './MasterImportPreviewTable';

interface MasterImportMenuProps {
  addLabel: string;
  importTitle: string;
  canCreate: boolean;
  canRead: boolean;
  onAddOne: () => void;
  summaryColumns?: MasterImportSummaryColumn[];
  downloadTemplate: () => Promise<void>;
  preview: (file: File) => Promise<MasterImportPreview>;
  commit: (file: File, previewToken: string) => Promise<{ imported: number }>;
}

export function MasterImportMenu({
  addLabel,
  importTitle,
  canCreate,
  canRead,
  onAddOne,
  summaryColumns,
  downloadTemplate,
  preview,
  commit,
}: Readonly<MasterImportMenuProps>) {
  const { t, currentLanguage } = useTranslation('common');
  const [opened, setOpened] = useState(false);
  const entity = addLabel.replace(/^(Tambah|Add)\s+/i, '').toLocaleLowerCase(currentLanguage);
  const entityTitle = entity
    ? entity.charAt(0).toLocaleUpperCase(currentLanguage) + entity.slice(1)
    : entity;
  const saveLabel = t('masterImport.saveEntity', { entity });
  const importLabel = t('masterImport.importEntity', { entity: entityTitle });

  return (
    <>
      {canCreate && (
        <Menu position="bottom-end" shadow="md" withArrow>
          <Menu.Target>
            <Button
              color="primary"
              leftSection={<IconPlus size={16} />}
              rightSection={<IconChevronDown size={16} />}
            >
              {addLabel}
            </Button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item leftSection={<IconPlus size={16} />} onClick={() => onAddOne()}>
              {addLabel}
            </Menu.Item>
            <Menu.Item leftSection={<IconUpload size={16} />} onClick={() => setOpened(true)}>
              {importLabel}
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      )}
      {!canCreate && canRead && (
        <Button
          variant="default"
          leftSection={<IconDownload size={16} />}
          onClick={() => setOpened(true)}
        >
          {importLabel}
        </Button>
      )}

      <MasterImportModal
        opened={opened}
        onClose={() => setOpened(false)}
        importTitle={importTitle}
        saveLabel={saveLabel}
        saveCountLabel={(count) => t('masterImport.saveCount', { count, entity })}
        summaryColumns={summaryColumns}
        canCreate={canCreate}
        canRead={canRead}
        downloadTemplate={downloadTemplate}
        preview={preview}
        commit={commit}
      />
    </>
  );
}

export default MasterImportMenu;
