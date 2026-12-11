import { useMemo } from 'react';
import { ActionIcon, Box, Burger, Group, Menu, Text, Tooltip } from '@mantine/core';
import { Plus, Notebook, Bank, AddressBook } from '@phosphor-icons/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { routes } from '@/router/routes';
import { NotificationBell } from '@/module/notifications';
import { useTranslation } from '@/i18n';
import { UserMenu } from '@/components/UserMenu/UserMenu';
import { AppSwitcher } from '@/components/AppSwitcher/AppSwitcher';
import { resolveSectionTitle } from '@/components/Navbar/navigationRegistry';

type HeaderNavProps = {
  mobileOpened?: boolean;
  toggleMobile?: () => void;
  desktopOpened?: boolean;
  toggleDesktop?: () => void;
};

const HeaderNav = ({ toggleMobile, mobileOpened }: HeaderNavProps) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { currentLanguage, t } = useTranslation('navigation');

  const section = useMemo(() => {
    const matched = resolveSectionTitle(pathname);
    if (matched) {
      return {
        title: t(matched.titleKey),
        group: t(matched.groupKey),
      };
    }
    return { title: 'Jurnal', group: 'ProApps' };
  }, [pathname, t]);
  const isSettings =
    pathname === routes.settings.main || pathname.startsWith(`${routes.settings.main}/`);

  return (
    <Group justify="space-between" w="100%" h="100%" wrap="nowrap" gap="md">
      {/* Left: burger + section title */}
      <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
        <Burger
          opened={mobileOpened}
          onClick={toggleMobile}
          hiddenFrom="md"
          size="sm"
          aria-label={t('openMenu')}
        />
        <Box style={{ minWidth: 0 }}>
          {isSettings ? (
            <Text fw={600} fz={{ base: 'sm', sm: 'md' }} truncate>
              {t('groupSettings')} / {section.title}
            </Text>
          ) : (
            <>
              <Text size="xs" c="dimmed" fw={600} tt="uppercase" lts={0.8} visibleFrom="xs">
                {section.group}
              </Text>
              <Text fw={700} fz={{ base: 'sm', sm: 'lg' }} c="dark.8" lh={1.2} truncate>
                {section.title}
              </Text>
            </>
          )}
        </Box>
      </Group>

      {/* Right: actions */}
      <Group gap={8} wrap="nowrap">
        <Menu shadow="md" width={220} radius="lg" position="bottom-end">
          <Menu.Target>
            <Tooltip label={t('quickCreate')} withArrow>
              <ActionIcon
                size={36}
                radius="md"
                variant="filled"
                color="primary"
                aria-label={t('quickCreate')}
              >
                <Plus size={18} weight="bold" />
              </ActionIcon>
            </Tooltip>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>{t('quickCreate')}</Menu.Label>
            <Menu.Item
              leftSection={<Notebook size={16} weight="duotone" />}
              onClick={() => navigate(routes.journalEntries.add)}
            >
              {t('journalTransactions')}
            </Menu.Item>
            <Menu.Item
              leftSection={<Bank size={16} weight="duotone" />}
              onClick={() => navigate(routes.bankCash.addReceive)}
            >
              {currentLanguage === 'id' ? 'Terima Uang' : 'Receive Money'}
            </Menu.Item>
            <Menu.Item
              leftSection={<Bank size={16} weight="duotone" />}
              onClick={() => navigate(routes.bankCash.addSent)}
            >
              {currentLanguage === 'id' ? 'Kirim Uang' : 'Send Money'}
            </Menu.Item>
            <Menu.Item
              leftSection={<AddressBook size={16} weight="duotone" />}
              onClick={() => navigate(routes.contacts.main)}
            >
              {t('contacts')}
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>

        <NotificationBell />

        <AppSwitcher />

        <UserMenu />
      </Group>
    </Group>
  );
};

export default HeaderNav;
