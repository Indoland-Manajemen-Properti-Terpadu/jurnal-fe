import { useState } from 'react';
import { Button, Menu } from '@mantine/core';
import { IconChevronDown, IconFileImport, IconPlus } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { useAuthStore } from '@/store/useAuthentications';
import type { SettingsImportKind } from '@/module/settings/infrastructure/settingsImportApi';
import { SettingsImportModal } from './SettingsImportModal';

type Props = {
  kind: SettingsImportKind;
  label: string;
  onAdd: () => void;
};

export function SettingsImportAction({ kind, label, onAdd }: Readonly<Props>) {
  const { t } = useTranslation('settings');
  const accessToken = useAuthStore((state) => state.accessToken);
  const [opened, setOpened] = useState(false);
  return (
    <>
      <Menu position="bottom-end" withinPortal>
        <Menu.Target>
          <Button
            color="primary"
            leftSection={<IconPlus size={16} />}
            rightSection={<IconChevronDown size={14} />}
          >
            {label}
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item leftSection={<IconPlus size={16} />} onClick={onAdd}>
            {t(`importSettings.addOne.${kind}`)}
          </Menu.Item>
          <Menu.Item leftSection={<IconFileImport size={16} />} onClick={() => setOpened(true)}>
            {t(`importSettings.import.${kind}`)}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <SettingsImportModal
        key={accessToken}
        kind={kind}
        opened={opened}
        onClose={() => setOpened(false)}
      />
    </>
  );
}
