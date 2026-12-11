import React, { useMemo, useState } from 'react';
import {
  ActionIcon,
  Box,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core';
import { IconBooks, IconChartBar, IconNotebook, IconSearch, IconX } from '@tabler/icons-react';
import { AppShellLayout } from '@/components/AppShellLayout';
import { EmptyState } from '@/components/EmptyState';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { ReportCard } from '@/module/reports/presentation/components/catalog/ReportCard';
import {
  reportCatalogData,
  reportCategories,
  reportSections,
  type ReportCategory,
} from '@/module/reports/presentation/components/catalog/reportCatalogData';
import classes from './ReportCatalogPage.module.css';

import { useTranslation } from '@/i18n';
import { useMyGrants } from '@/module/user-management';

const categoryIcons = {
  all: IconBooks,
  financial: IconChartBar,
  ledger: IconNotebook,
  management: IconChartBar,
} as const;

export default function ReportCatalogPage() {
  const { t, currentLanguage } = useTranslation('reports');
  const [activeCategory, setActiveCategory] = useState<ReportCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { can, isReady } = useMyGrants();

  const availableReports = useMemo(
    () =>
      reportCatalogData.filter(
        (report) => !report.menuId || !isReady || can(report.menuId, 'read')
      ),
    [isReady, can]
  );
  const sections = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return reportSections
      .filter((section) => activeCategory === 'all' || section.category === activeCategory)
      .map((section) => ({
        ...section,
        reports: availableReports.filter(
          (report) =>
            report.category === section.category &&
            (!query ||
              `${t(report.titleKey)} ${t(report.englishTitleKey)} ${t(report.descriptionKey)}`
                .toLowerCase()
                .includes(query))
        ),
      }))
      .filter((section) => section.reports.length > 0);
  }, [activeCategory, searchQuery, currentLanguage, availableReports]);

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <ModuleHeader
            icon={IconBooks}
            title={t('catalog.pageTitle')}
            description={t('catalog.pageSubtitle')}
          />

          <Paper withBorder radius="lg" p={0} bg="white" className={classes.catalog}>
            <div className={classes.categories} role="group" aria-label={t('catalog.pageTitle')}>
              {reportCategories.map((category) => {
                const CategoryIcon = categoryIcons[category.value];
                const count =
                  category.value === 'all'
                    ? availableReports.length
                    : availableReports.filter((report) => report.category === category.value)
                        .length;
                return (
                  <UnstyledButton
                    key={category.value}
                    type="button"
                    className={classes.category}
                    data-active={activeCategory === category.value}
                    aria-pressed={activeCategory === category.value}
                    onClick={() => setActiveCategory(category.value)}
                  >
                    <CategoryIcon size={18} stroke={1.7} aria-hidden="true" />
                    <span>{t(category.labelKey)}</span>
                    <span className={classes.categoryCount}>{count}</span>
                  </UnstyledButton>
                );
              })}
            </div>

            <div className={classes.searchRow}>
              <TextInput
                placeholder={t('catalog.searchPlaceholder')}
                aria-label={t('catalog.searchPlaceholder')}
                leftSection={<IconSearch size={18} />}
                rightSection={
                  searchQuery ? (
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="gray"
                      aria-label={t('common.resetSearch')}
                      onClick={() => setSearchQuery('')}
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  ) : null
                }
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.currentTarget.value)}
                className={classes.searchInput}
                radius="md"
              />
            </div>

            {sections.length === 0 ? (
              <EmptyState
                title={t('catalog.notFound')}
                description={t('catalog.noMatch', { query: searchQuery })}
                actionLabel={t('common.resetSearch')}
                onAction={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                py={48}
              />
            ) : (
              <div className={classes.sections}>
                {sections.map((section) => (
                  <Stack
                    key={section.category}
                    gap="md"
                    component="section"
                    className={classes.section}
                  >
                    <Group justify="space-between" align="baseline" wrap="wrap" gap="xs">
                      <Group gap="sm" align="baseline">
                        <Text fw={700} fz="lg" c="dark.9" component="h2">
                          {t(section.titleKey)}
                        </Text>
                        <Text fz="sm" c="dimmed">
                          {t(section.hintKey)}
                        </Text>
                      </Group>
                      <Text fz="xs" c="dimmed">
                        {t('catalog.reportCount', { count: section.reports.length })}
                      </Text>
                    </Group>
                    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                      {section.reports.map((report) => (
                        <ReportCard key={report.id} report={report} />
                      ))}
                    </SimpleGrid>
                  </Stack>
                ))}
              </div>
            )}
          </Paper>
        </Stack>
      </Box>
    </AppShellLayout>
  );
}
