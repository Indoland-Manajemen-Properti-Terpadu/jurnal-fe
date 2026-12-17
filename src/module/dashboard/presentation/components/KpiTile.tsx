import type { ReactNode } from 'react';
import { Group, Skeleton, Text, UnstyledButton } from '@mantine/core';
import { IconArrowUpRight, type TablerIcon } from '@tabler/icons-react';
import classes from './dashboard.module.css';

type KpiTileProps = {
  label: string;
  value: string;
  icon: TablerIcon;
  hint: ReactNode;
  loading: boolean;
  onClick: () => void;
};

export function KpiTile({
  label,
  value,
  icon: Icon,
  hint,
  loading,
  onClick,
}: Readonly<KpiTileProps>) {
  return (
    <UnstyledButton
      className={classes.kpiButton}
      onClick={onClick}
      disabled={loading || value === '—'}
    >
      <Group gap="xs" wrap="nowrap">
        <Icon size={18} stroke={1.7} className={classes.metricIcon} />
        <Text size="sm" fw={500}>
          {label}
        </Text>
        <IconArrowUpRight size={16} className={classes.kpiArrow} />
      </Group>
      {loading ? <Skeleton h={30} my="xs" /> : <Text className={classes.kpiValue}>{value}</Text>}
      <Text size="xs" fw={500}>
        {loading ? '…' : hint}
      </Text>
    </UnstyledButton>
  );
}
