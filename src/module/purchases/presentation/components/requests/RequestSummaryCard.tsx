import { Anchor, Badge, Box, Group, Stack, Text, ThemeIcon } from '@mantine/core';
import {
  IconBriefcase,
  IconClipboardText,
  IconListDetails,
  IconPaperclip,
  IconPackage,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { PurchaseRequest } from '@/module/purchases/domain/purchaseRequest';
import { InfoGrid } from '@/module/purchases/presentation/components/shared/InfoGrid';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import {
  formatDay,
  formatQuantity,
} from '@/module/purchases/presentation/components/shared/format';

const DASH = '-';

/** The facts, the IOM and the lines of a request. */
export const RequestSummaryCard = ({ request }: Readonly<{ request: PurchaseRequest }>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const { requester } = request;

  return (
    <Stack gap="lg">
      <SectionCard
        icon={IconClipboardText}
        label
        flush
        title={t('requests.detail.infoTitle')}
        subtitle={t('requests.detail.infoSubtitle')}
      >
        <InfoGrid
          items={[
            { label: t('common.purpose'), value: request.purpose },
            {
              label: t('requests.detail.requester'),
              value: requester ? (
                <>
                  {requester.name}
                  {requester.title && (
                    <Text size="xs" c="dimmed">
                      {requester.title}
                    </Text>
                  )}
                </>
              ) : (
                DASH
              ),
            },
            {
              label: t('requests.detail.route'),
              value: request.procurement.route
                ? t(`procurement.route.${request.procurement.route}`)
                : t('requests.detail.routePending'),
            },
            {
              label: t('requests.detail.deliveryWarehouse'),
              value: request.deliveryWarehouse?.name ?? (
                <Text c="dimmed" fw={400}>
                  {t('requests.detail.deliveryWarehousePending')}
                </Text>
              ),
            },
            { label: t('requests.detail.requesterNote'), value: request.memo, span: 2 },
          ]}
        />
      </SectionCard>

      <SectionCard
        icon={IconPaperclip}
        label
        flush
        title={t('requests.detail.iomTitle')}
        subtitle={t('requests.detail.iomSubtitle')}
        count={t('requests.detail.iomFileCount', { count: request.iom.attachments.length })}
      >
        <InfoGrid
          items={[
            { label: t('requests.detail.iomNumber'), value: request.iom.number },
            {
              label: t('requests.detail.iomDate'),
              value: formatDay(request.iom.date, currentLanguage),
            },
          ]}
        />
        {request.iom.attachments.length > 0 ? (
          <Stack
            gap={6}
            px="lg"
            py="md"
            style={{ borderTop: '1px solid var(--jurnal-color-border-subtle)' }}
          >
            {request.iom.attachments.map((file) => (
              <Group key={file.id} gap={8} wrap="nowrap">
                <IconPaperclip size={14} />
                <Anchor href={file.url} target="_blank" rel="noreferrer" size="sm" truncate>
                  {file.name}
                </Anchor>
              </Group>
            ))}
          </Stack>
        ) : (
          <Text
            size="sm"
            c="dimmed"
            px="lg"
            py="md"
            style={{ borderTop: '1px solid var(--jurnal-color-border-subtle)' }}
          >
            {t('requests.detail.iomEmpty')}
          </Text>
        )}
      </SectionCard>

      <SectionCard
        icon={IconListDetails}
        label
        flush
        title={t('requests.detail.itemsTitle')}
        subtitle={t('requests.detail.itemsSubtitle')}
        count={t('requests.detail.itemsCount', { count: request.items.length })}
      >
        <Stack gap={0}>
          {request.items.map((item, index) => {
            const ItemIcon = item.kind === 'SERVICE' ? IconBriefcase : IconPackage;
            return (
              <Group
                key={item.id}
                px="lg"
                py="md"
                wrap="nowrap"
                gap="md"
                style={
                  index < request.items.length - 1
                    ? { borderBottom: '1px solid var(--jurnal-color-border-subtle)' }
                    : undefined
                }
              >
                <ThemeIcon
                  size={48}
                  radius="md"
                  variant="light"
                  color={item.kind === 'SERVICE' ? 'violet' : 'primary'}
                  style={{ flexShrink: 0 }}
                >
                  <ItemIcon size={24} stroke={1.8} />
                </ThemeIcon>
                <Box style={{ minWidth: 0, flex: 1 }}>
                  <Text fw={700}>{item.product?.name ?? (item.description || DASH)}</Text>
                  {item.product && item.description && (
                    <Text size="sm" c="dimmed">
                      {item.description}
                    </Text>
                  )}
                  {item.specification && (
                    <Text size="sm" c="dimmed">
                      {item.specification}
                    </Text>
                  )}
                </Box>
                <Badge
                  color="gray"
                  variant="outline"
                  radius="xl"
                  tt="none"
                  style={{ flexShrink: 0 }}
                >
                  {formatQuantity(item.quantity)} {item.unit?.name ?? ''}
                </Badge>
              </Group>
            );
          })}
        </Stack>
        <Text
          size="sm"
          c="dimmed"
          px="lg"
          py="sm"
          bg="var(--jurnal-color-table-header)"
          style={{ borderTop: '1px solid var(--jurnal-color-border-subtle)' }}
        >
          {t('requests.detail.noPriceHint')}
        </Text>
      </SectionCard>
    </Stack>
  );
};
