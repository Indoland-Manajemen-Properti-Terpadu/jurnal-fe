import {
  ActionIcon,
  Button,
  Group,
  NumberInput,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { IconPlus, IconReceipt2, IconTrash } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { sumMinor, toMinor } from '@/lib/money/money';
import { type ExpenseDraftInput } from '@/module/costs/domain/expense';
import { formatExpenseAmount } from '@/module/costs/presentation/format';
import ExpenseFormSectionCard from './ExpenseFormSectionCard';

interface ExpenseLinesSectionProps {
  lines: ExpenseDraftInput['lines'];
  hasErrors: boolean;
  currentLanguage: string;
  onLinesChange: (lines: ExpenseDraftInput['lines']) => void;
  onLineChange: (index: number, patch: Partial<ExpenseDraftInput['lines'][number]>) => void;
}

export default function ExpenseLinesSection({
  lines,
  hasErrors,
  currentLanguage,
  onLinesChange,
  onLineChange,
}: Readonly<ExpenseLinesSectionProps>) {
  const { t } = useTranslation('costs');
  const total = Number(sumMinor(lines.map((line) => toMinor(line.gross || 0))) / 100);

  return (
    <ExpenseFormSectionCard
      icon={IconReceipt2}
      title={t('form.linesTitle')}
      description={t('form.linesHint')}
    >
      <Stack gap="sm">
        <Table.ScrollContainer minWidth={760} type="native">
          <Table verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('form.category')}</Table.Th>
                <Table.Th>{t('form.descriptionLine')}</Table.Th>
                <Table.Th>{t('form.gross')}</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {lines.map((line, index) => (
                <Table.Tr key={index}>
                  <Table.Td>
                    <TextInput
                      aria-label={t('form.category')}
                      placeholder={t('form.categoryPlaceholder')}
                      maxLength={100}
                      value={line.category}
                      onChange={(event) =>
                        onLineChange(index, { category: event.currentTarget.value })
                      }
                      error={hasErrors && !line.category.trim() ? t('form.required') : undefined}
                    />
                  </Table.Td>
                  <Table.Td>
                    <TextInput
                      aria-label={t('form.descriptionLine')}
                      value={line.description}
                      onChange={(event) =>
                        onLineChange(index, { description: event.currentTarget.value })
                      }
                      error={hasErrors && !line.description.trim() ? t('form.required') : undefined}
                    />
                  </Table.Td>
                  <Table.Td>
                    <NumberInput
                      aria-label={t('form.gross')}
                      leftSection={<Text size="sm">Rp</Text>}
                      min={0}
                      decimalScale={2}
                      decimalSeparator={currentLanguage === 'en' ? '.' : ','}
                      thousandSeparator={currentLanguage === 'en' ? ',' : '.'}
                      value={line.gross}
                      onChange={(gross) =>
                        onLineChange(index, { gross: typeof gross === 'number' ? gross : '' })
                      }
                      error={
                        hasErrors && !(Number(line.gross) > 0)
                          ? t('form.amountPositive')
                          : undefined
                      }
                    />
                  </Table.Td>
                  <Table.Td>
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      aria-label={t('form.removeLine')}
                      disabled={lines.length <= 1}
                      onClick={() =>
                        onLinesChange(lines.filter((_, lineIndex) => lineIndex !== index))
                      }
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Group justify="space-between" align="center">
          <Button
            variant="subtle"
            leftSection={<IconPlus size={16} />}
            onClick={() =>
              onLinesChange([
                ...lines,
                { category: '', description: '', gross: '', account: '', ppn: false },
              ])
            }
          >
            {t('form.addLine')}
          </Button>
          <Group gap="md">
            <Text size="sm" c="dimmed">
              {t('form.total')}
            </Text>
            <Text fw={700} size="lg">
              {formatExpenseAmount(total, currentLanguage)}
            </Text>
          </Group>
        </Group>
      </Stack>
    </ExpenseFormSectionCard>
  );
}
