import React, { useState } from 'react';
import { ActionIcon, Box, Button, Grid, Group, Menu, Paper, Stack, Tooltip } from '@mantine/core';
import {
  IconBuildingWarehouse,
  IconChevronDown,
  IconPlus,
  IconRefresh,
  IconUpload,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { routes } from '@/router/routes';
import { useTranslation } from '@/i18n';
import { AssetListParams } from '@/module/assets/domain/asset';
import { AssetStatsGrid } from '@/module/assets/presentation/components/AssetStatsGrid';
import { AssetNeedActionsDialog } from '@/module/assets/presentation/components/AssetNeedActionsDialog';
import { AssetImportModal } from '@/module/assets/presentation/components/AssetImportModal';
import { AssetTable } from '@/module/assets/presentation/components/AssetTable';
import { NeedsYouCard } from '@/module/assets/presentation/components/NeedsYouCard';
import { useAssetListParams } from '@/module/assets/presentation/hooks/useAssetListParams';
import { useAssetSummary, useAssets } from '@/module/assets/presentation/hooks/useAssetQueries';

export function AssetPage() {
  const navigate = useNavigate();
  const { t } = useTranslation('assets');
  const [importOpened, setImportOpened] = useState(false);
  const filters = useAssetListParams();

  const listParams: AssetListParams = {
    page: filters.page,
    limit: filters.limit,
    status: filters.status,
    search: filters.search,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
  };
  const list = useAssets(listParams);
  const summary = useAssetSummary();

  const goToNew = () => navigate(routes.assets.new);

  const refetch = () => {
    list.refetch();
    summary.refetch();
  };

  return (
    <>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <ModuleHeader
            icon={IconBuildingWarehouse}
            title={t('moduleTitle')}
            description={t('moduleSubtitle')}
            actions={
              <Group gap="sm" wrap="wrap">
                <AssetNeedActionsDialog />
                <Tooltip label={t('refreshData')} withArrow>
                  <ActionIcon
                    variant="default"
                    size="lg"
                    radius="md"
                    aria-label={t('refreshData')}
                    onClick={refetch}
                    loading={list.isFetching || summary.isFetching}
                  >
                    <IconRefresh size={18} />
                  </ActionIcon>
                </Tooltip>

                <Menu position="bottom-end" withinPortal shadow="md" radius="md">
                  <Menu.Target>
                    <Button
                      color="primary"
                      size="md"
                      radius="md"
                      leftSection={<IconPlus size={18} />}
                      rightSection={<IconChevronDown size={16} />}
                    >
                      {t('recordAsset')}
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Item leftSection={<IconPlus size={16} />} onClick={goToNew}>
                      {t('addAsset')}
                    </Menu.Item>
                    <Menu.Item
                      leftSection={<IconUpload size={16} />}
                      onClick={() => setImportOpened(true)}
                    >
                      {t('importAssets.menu')}
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </Group>
            }
          />

          <Grid gutter="md" align="stretch">
            <Grid.Col span={{ base: 12, lg: 7 }}>
              <NeedsYouCard />
            </Grid.Col>
            <Grid.Col span={{ base: 12, lg: 5 }}>
              <AssetStatsGrid summary={summary.data} loading={summary.isLoading} compact />
            </Grid.Col>
          </Grid>

          <Paper withBorder radius="lg" p="md" bg="white">
            <AssetTable
              assets={list.data?.items ?? []}
              pagination={list.data?.pagination}
              counts={summary.data?.counts}
              filters={filters}
              loading={list.isLoading}
              onAddNew={() => goToNew()}
              onViewDetail={(asset) => navigate(routes.assets.detail.replace(':id', asset.id))}
            />
          </Paper>
        </Stack>
      </Box>
      <AssetImportModal opened={importOpened} onClose={() => setImportOpened(false)} />
    </>
  );
}

export default AssetPage;
