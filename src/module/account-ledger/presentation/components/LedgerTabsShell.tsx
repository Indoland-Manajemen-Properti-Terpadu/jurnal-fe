import type { ReactNode } from 'react';
import { Paper, Tabs } from '@mantine/core';

interface LedgerTabsShellProps {
  activeTab: string;
  defaultTab: string;
  onChange: (tab: string) => void;
  tabs: ReactNode;
  panels: ReactNode;
}

/** Card, pill tab list and panels container shared by both ledger variants. */
export const LedgerTabsShell: React.FC<LedgerTabsShellProps> = ({
  activeTab,
  defaultTab,
  onChange,
  tabs,
  panels,
}) => (
  <Paper withBorder radius="lg" p={0} bg="white" shadow="xs" style={{ overflow: 'hidden' }}>
    <Tabs
      value={activeTab}
      onChange={(value) => onChange(value || defaultTab)}
      color="primary"
      variant="pills"
      radius="md"
    >
      <Tabs.List px="lg" py="sm">
        {tabs}
      </Tabs.List>
      {panels}
    </Tabs>
  </Paper>
);
