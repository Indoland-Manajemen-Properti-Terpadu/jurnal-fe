import { useMemo } from 'react';
import { useForm } from '@mantine/form';
import { t } from '@/i18n';
import type { Product, ProductFormValues } from '@/module/products/domain/product';
import {
  accountChoices,
  enrichAccountOptions,
  formatTaxLabel,
  priceError,
  requiredWhen,
  toInitialValues,
} from '@/module/products/domain/productRules';
import {
  useAccountOptions,
  useCategories,
  useProductAccountCategories,
  useTaxes,
  useUnits,
} from './useProductQueries';

const tp = (key: string) => t(key, undefined, 'products');

export const useProductForm = (product?: Product) => {
  const categories = useCategories();
  const taxes = useTaxes();
  // Sales and purchase accounts come from their own typed lists; the full list serves the
  // receivable and inventory accounts and any account a product already uses.
  const accounts = useAccountOptions();
  const salesAccounts = useAccountOptions('sales');
  const purchaseAccounts = useAccountOptions('purchase');
  const categoryAccounts = useProductAccountCategories();
  const units = useUnits();

  const form = useForm<ProductFormValues>({
    initialValues: toInitialValues(product),
    validate: {
      name: (value) => (value.trim() ? null : tp('form.nameRequired')),
      productCategory: (value) => (value ? null : tp('form.categoryRequired')),
      unit: (value) => (value ? null : tp('form.unitRequired')),
      buyingInfo: {
        unitPrice: (value, values) =>
          priceError(
            values.buyingInfo.isPurchased,
            value,
            tp('form.buyPriceRequired'),
            tp('form.buyPriceMin')
          ),
        purchaseAccount: (value, values) =>
          requiredWhen(values.buyingInfo.isPurchased, value, tp('form.purchaseAccountRequired')),
      },
      sellingInfo: {
        unitPrice: (value, values) =>
          priceError(
            values.sellingInfo.isSold,
            value,
            tp('form.sellPriceRequired'),
            tp('form.sellPriceMin')
          ),
        salesAccount: (value, values) =>
          requiredWhen(values.sellingInfo.isSold, value, tp('form.salesAccountRequired')),
        accountReceivable: (value, values) =>
          requiredWhen(values.sellingInfo.isSold, value, tp('form.receivableAccountRequired')),
      },
      inventoryInfo: {
        inventoryAccount: (value, values) =>
          requiredWhen(values.inventoryInfo.isTracked, value, tp('form.inventoryAccountRequired')),
      },
    },
  });

  const categoryOptions = useMemo(() => categoryAccounts.data ?? [], [categoryAccounts.data]);
  const allOptions = useMemo(
    () => enrichAccountOptions(accounts.data ?? [], categoryOptions),
    [accounts.data, categoryOptions]
  );
  const salesOptions = useMemo(
    () => enrichAccountOptions(salesAccounts.data ?? [], categoryOptions),
    [salesAccounts.data, categoryOptions]
  );
  const purchaseOptions = useMemo(
    () => enrichAccountOptions(purchaseAccounts.data ?? [], categoryOptions),
    [purchaseAccounts.data, categoryOptions]
  );

  // Account categories are the source of eligibility; a legacy selection stays visible but disabled.
  const purchaseAccountData = useMemo(
    () =>
      accountChoices(purchaseOptions, categoryOptions, product?.buyingInfo.purchaseAccount, [
        'HPP',
        'BOP',
        'BLN',
      ]).map((a) => ({ value: a.id, label: a.label, disabled: a.disabled })),
    [purchaseOptions, categoryOptions, product?.buyingInfo.purchaseAccount]
  );

  const inventoryAccountData = useMemo(
    () =>
      accountChoices(
        allOptions,
        categoryOptions,
        product?.inventoryInfo.inventoryAccount,
        ['PSD'],
        true
      ).map((a) => ({ value: a.id, label: a.label, disabled: a.disabled })),
    [allOptions, categoryOptions, product?.inventoryInfo.inventoryAccount]
  );

  // Category rules govern each list; a legacy selection stays visible but disabled if invalid.
  const salesAccountData = useMemo(
    () =>
      accountChoices(salesOptions, categoryOptions, product?.sellingInfo.salesAccount, [
        'PDP',
        'PLN',
      ]).map((a) => ({ value: a.id, label: a.label, disabled: a.disabled })),
    [salesOptions, categoryOptions, product?.sellingInfo.salesAccount]
  );

  const receivableAccountData = useMemo(
    () =>
      accountChoices(
        allOptions,
        categoryOptions,
        product?.sellingInfo.accountReceivable,
        ['AR'],
        true
      ).map((a) => ({ value: a.id, label: a.label, disabled: a.disabled })),
    [allOptions, categoryOptions, product?.sellingInfo.accountReceivable]
  );

  const unitData = useMemo(
    () => (units.data?.items ?? []).map((u) => ({ value: u.id, label: u.name })),
    [units.data?.items]
  );

  const taxData = useMemo(
    () => (taxes.data ?? []).map((tax) => ({ value: tax.id, label: formatTaxLabel(tax) })),
    [taxes.data]
  );

  const categoryData = useMemo(
    () => (categories.data?.items ?? []).map((c) => ({ value: c.id, label: c.name })),
    [categories.data?.items]
  );

  return {
    form,
    purchaseAccountData,
    inventoryAccountData,
    salesAccountData,
    receivableAccountData,
    unitData,
    unitsLoading: units.isLoading,
    taxData,
    categoryData,
    categoriesLoading: categories.isLoading,
  };
};

export type ProductFormApi = ReturnType<typeof useProductForm>['form'];
export type SelectOption = { value: string; label: string };
