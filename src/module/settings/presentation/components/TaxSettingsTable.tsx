import type { ReactNode } from 'react';
import { Badge, Button, Menu, Paper, Table, Text } from '@mantine/core';
import { IconDotsVertical, IconTrash } from '@tabler/icons-react';
import type { AccountRef, Tax } from '@/module/settings/domain/settingTypes';

type TaxSettingsTableProps = {
  taxes: Tax[];
  isPpnTax: (tax: Tax) => boolean;
  accountCell: (account: AccountRef | undefined) => ReactNode;
  labels: {
    name: string;
    rate: string;
    impact: string;
    salesAccount: string;
    purchaseAccount: string;
    status: string;
    actions: string;
    active: string;
    inactive: string;
    impactAdd: string;
    impactDeduct: string;
    edit: string;
    activate: string;
    deactivate: string;
    delete: string;
    dpp: string;
  };
  onEdit: (tax: Tax) => void;
  onToggle: (tax: Tax) => void;
  onDelete: (tax: Tax) => void;
};

export function TaxSettingsTable({
  taxes,
  isPpnTax,
  accountCell,
  labels,
  onEdit,
  onToggle,
  onDelete,
}: Readonly<TaxSettingsTableProps>) {
  return (
    <Paper withBorder radius="md" m="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
      <Table.ScrollContainer minWidth={900}>
        <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
          <Table.Thead bg="gray.0">
            <Table.Tr>
              <Table.Th>{labels.name}</Table.Th>
              <Table.Th>{labels.rate}</Table.Th>
              <Table.Th>{labels.impact}</Table.Th>
              <Table.Th>{labels.salesAccount}</Table.Th>
              <Table.Th>{labels.purchaseAccount}</Table.Th>
              <Table.Th>{labels.status}</Table.Th>
              <Table.Th style={{ textAlign: 'center' }}>{labels.actions}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {taxes.map((tax) => (
              <Table.Tr key={tax.id}>
                <Table.Td>
                  <Text fw={600} size="sm" c="dark.8">
                    {tax.name}
                  </Text>
                </Table.Td>
                <Table.Td>
                  {tax.rate}%
                  {(tax.dppNumerator ?? 1) !== (tax.dppDenominator ?? 1) && (
                    <Text size="xs" c="dimmed">
                      {`${labels.dpp} ${tax.dppNumerator}/${tax.dppDenominator}`}
                    </Text>
                  )}
                </Table.Td>
                <Table.Td>{isPpnTax(tax) ? labels.impactAdd : labels.impactDeduct}</Table.Td>
                <Table.Td>{accountCell(tax.salesAccount)}</Table.Td>
                <Table.Td>{accountCell(tax.purchaseAccount)}</Table.Td>
                <Table.Td>
                  <Badge color={tax.isActive === false ? 'gray' : 'green'} variant="light">
                    {tax.isActive === false ? labels.inactive : labels.active}
                  </Badge>
                </Table.Td>
                <Table.Td style={{ textAlign: 'center' }}>
                  <Menu position="bottom-end" withinPortal>
                    <Menu.Target>
                      <Button
                        aria-label={`${labels.actions} ${tax.name}`}
                        variant="subtle"
                        size="xs"
                        px={6}
                      >
                        <IconDotsVertical size={16} />
                      </Button>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item onClick={() => onEdit(tax)}>{labels.edit}</Menu.Item>
                      <Menu.Item onClick={() => onToggle(tax)}>
                        {tax.isActive === false ? labels.activate : labels.deactivate}
                      </Menu.Item>
                      <Menu.Item
                        color="red"
                        leftSection={<IconTrash size={15} />}
                        onClick={() => onDelete(tax)}
                      >
                        {labels.delete}
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  );
}
