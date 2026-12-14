import { useMemo } from 'react';
import { useForm } from '@mantine/form';
import { useTranslation } from '@/i18n';
import { dueDateFromTerm, emptyLine } from '@/module/sales/domain/saleForm';
import {
  DEFAULT_ORDER_DAYS,
  emptyOrderForm,
  validateOrderStep,
  type OrderFormValues,
  type OrderStepId,
} from '@/module/sales/domain/saleOrderForm';
import { calculateSaleTotals } from '@/module/sales/domain/saleTotals';
import { saleTaxChoices } from '@/module/sales/domain/saleTax';
import { useSalePaymentTerms, useSaleProductOptions, useSaleTaxes } from './useSaleQueries';

const localToday = (): string => new Date().toLocaleDateString('en-CA');

/** Form state, lookups and the live estimate of one order. */
export function useOrderForm(initial?: OrderFormValues) {
  const { t } = useTranslation('salesOrders');
  const productsQuery = useSaleProductOptions();
  const taxesQuery = useSaleTaxes();
  const termsQuery = useSalePaymentTerms();
  const form = useForm<OrderFormValues>({ initialValues: initial ?? emptyOrderForm(localToday()) });

  /** Picking a product fills its price, description and default tax. */
  const changeProduct = (index: number, productId: string | null) => {
    form.setFieldValue(`items.${index}.productId`, productId || '');
    const product = (productsQuery.data || []).find((p) => p.value === productId);
    if (!product) {
      form.setFieldValue(`items.${index}.unit`, '');
      return;
    }
    form.setFieldValue(`items.${index}.unitPrice`, product.price || 0);
    form.setFieldValue(`items.${index}.description`, product.name || '');
    form.setFieldValue(`items.${index}.unit`, product.unit || '');
    form.setFieldValue(`items.${index}.taxId`, '');
    form.setFieldValue(`items.${index}.taxIds`, product.taxId ? [product.taxId] : []);
  };

  const changeLine = (index: number, patch: Record<string, unknown>) =>
    Object.entries(patch).forEach(([key, value]) =>
      form.setFieldValue(`items.${index}.${key}`, value)
    );

  /** A new date moves the target along only while it would otherwise fall behind. */
  const changeTransactionDate = (value: string) => {
    form.setFieldValue('transactionDate', value);
    if (value && form.values.targetDate < value) {
      form.setFieldValue('targetDate', dueDateFromTerm(value, DEFAULT_ORDER_DAYS));
    }
  };

  /** Runs one step's validation, shows its messages, and says whether it passed. */
  const checkStep = (step: OrderStepId): boolean => {
    const errors = validateOrderStep(step, form.values);
    form.setErrors(Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)])));
    return Object.keys(errors).length === 0;
  };

  const taxOptions = useMemo(() => saleTaxChoices(taxesQuery.data || []), [taxesQuery.data]);
  const taxesById = useMemo(() => new Map(taxOptions.map((tax) => [tax.value, tax])), [taxOptions]);
  const { items, discountType, discountValue, isPriceIncludeTax } = form.values;
  const totals = useMemo(
    () =>
      calculateSaleTotals({
        lines: items.map((item) => ({
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          taxRate: item.taxId ? taxesById.get(item.taxId)?.rate || 0 : 0,
          taxes: (item.taxIds ?? (item.taxId ? [item.taxId] : []))
            .map((id) => taxesById.get(id))
            .filter((tax) => tax !== undefined)
            .map((tax) => ({ id: tax.value, name: tax.label, rate: tax.rate, effect: tax.effect })),
        })),
        discountType,
        discountValue,
        withholdingType: 'nominal',
        withholdingValue: 0,
        isPriceIncludeTax,
      }),
    [items, discountType, discountValue, isPriceIncludeTax, taxesById]
  );

  return {
    form,
    totals,
    checkStep,
    changeProduct,
    changeLine,
    changeTransactionDate,
    addLine: () => form.insertListItem('items', emptyLine()),
    removeLine: (index: number) => form.removeListItem('items', index),
    productOptions: (productsQuery.data || []).map((p) => ({
      value: p.value,
      label: `${p.name} (${p.code || '-'})`,
    })),
    taxOptions,
    termOptions: (termsQuery.data || []).map((term) => ({ value: term.id, label: term.name })),
  };
}

export type OrderFormApi = ReturnType<typeof useOrderForm>;
