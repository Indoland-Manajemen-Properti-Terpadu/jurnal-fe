import { Button, Modal, SimpleGrid, Stack, Text } from '@mantine/core';
import {
  IconBrandInstagram,
  IconBrandTelegram,
  IconBrandWhatsapp,
  IconCopy,
  IconMailForward,
  IconShare,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';

type ExpenseApprovalShareModalProps = Readonly<{
  opened: boolean;
  onClose: () => void;
  onWhatsApp: () => void;
  onTelegram: () => void;
  onEmail: () => void;
  onInstagram: () => void;
  onCopyLink: () => void;
  onOtherApps: () => void;
}>;

export default function ExpenseApprovalShareModal({
  opened,
  onClose,
  onWhatsApp,
  onTelegram,
  onEmail,
  onInstagram,
  onCopyLink,
  onOtherApps,
}: ExpenseApprovalShareModalProps) {
  const { t } = useTranslation('costs');

  return (
    <Modal opened={opened} onClose={onClose} title={t('detail.shareApproval')} centered size="sm">
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {t('detail.shareOptionsDescription')}
        </Text>
        <SimpleGrid cols={1} spacing="xs">
          <Button
            variant="light"
            leftSection={<IconBrandWhatsapp size={18} />}
            onClick={onWhatsApp}
          >
            WhatsApp
          </Button>
          <Button
            variant="light"
            leftSection={<IconBrandTelegram size={18} />}
            onClick={onTelegram}
          >
            Telegram
          </Button>
          <Button variant="light" leftSection={<IconMailForward size={18} />} onClick={onEmail}>
            {t('detail.shareViaEmail')}
          </Button>
          <Button
            variant="light"
            leftSection={<IconBrandInstagram size={18} />}
            onClick={onInstagram}
          >
            {t('detail.shareViaInstagram')}
          </Button>
          <Button variant="light" leftSection={<IconCopy size={18} />} onClick={onCopyLink}>
            {t('detail.copyApprovalLink')}
          </Button>
          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <Button variant="default" leftSection={<IconShare size={18} />} onClick={onOtherApps}>
              {t('detail.shareViaOtherApps')}
            </Button>
          )}
        </SimpleGrid>
      </Stack>
    </Modal>
  );
}
