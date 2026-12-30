import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { t } from '@/i18n';
import {
  createCategory,
  createProduct,
  createTagOption,
  createUnit,
  deleteCategory,
  deleteProduct,
  deleteUnit,
  commitProductImport,
  downloadProductImportTemplate,
  fetchAccountOptions,
  fetchProductAccountCategories,
  type AccountListType,
  fetchAllProducts,
  fetchCategories,
  fetchProduct,
  fetchProducts,
  fetchTagOptions,
  fetchTaxes,
  fetchUnits,
  getApiErrorMessage,
  previewProductImport,
  type ProductImportResource,
  updateCategory,
  updateProduct,
  updateUnit,
} from '@/module/products/infrastructure/productApi';
import type {
  MasterDataInput,
  ProductCategory,
  ProductFormValues,
  ProductListParams,
  ProductUnit,
} from '@/module/products/domain/product';

export const productKeys = {
  all: ['products'] as const,
  everything: ['products', 'all'] as const,
  list: (params: ProductListParams) => ['products', 'list', params] as const,
  detail: (id: string) => ['products', 'detail', id] as const,
  categories: ['product-categories'] as const,
  units: ['product-units'] as const,
  taxes: ['taxes'] as const,
  // Under `all`, so saving a product also re-reads the tags it may have created.
  tagOptions: ['products', 'tag-options'] as const,
  accounts: ['product-account-options'] as const,
  accountCategories: ['product-account-categories'] as const,
};

export const useProductImport = (resource: ProductImportResource) => {
  const queryClient = useQueryClient();

  return {
    downloadTemplate: () => downloadProductImportTemplate(resource),
    preview: (file: File) => previewProductImport(resource, file),
    commit: async (file: File, previewToken: string) => {
      const result = await commitProductImport(resource, file, previewToken);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: productKeys.all }),
        queryClient.invalidateQueries({ queryKey: productKeys.categories }),
        queryClient.invalidateQueries({ queryKey: productKeys.units }),
      ]);
      return { imported: result.imported };
    },
  };
};

const tp = (key: string, params?: Record<string, string | number>) => t(key, params, 'products');

const notifySuccess = (message: string) =>
  notifications.show({ color: 'teal', title: tp('notify.successTitle'), message });

const notifyError = (error: unknown, fallback: string) =>
  notifications.show({
    color: 'red',
    title: tp('notify.errorTitle'),
    message: getApiErrorMessage(error, fallback),
  });

/* ---------- Queries ---------- */

export const useProducts = (params: ProductListParams) =>
  useQuery({
    queryKey: productKeys.list(params),
    queryFn: () => fetchProducts(params),
    placeholderData: keepPreviousData,
  });

export const useAllProducts = () =>
  useQuery({ queryKey: productKeys.everything, queryFn: fetchAllProducts });

export const useProduct = (id: string | undefined) =>
  useQuery({
    queryKey: productKeys.detail(id ?? ''),
    queryFn: () => fetchProduct(id as string),
    enabled: Boolean(id),
  });

export const useCategories = () =>
  useQuery({ queryKey: productKeys.categories, queryFn: () => fetchCategories() });

export const useUnits = () =>
  useQuery({ queryKey: productKeys.units, queryFn: () => fetchUnits() });

export const useTaxes = () =>
  useQuery({ queryKey: productKeys.taxes, queryFn: fetchTaxes, staleTime: 5 * 60_000 });

export const useTagOptions = () =>
  useQuery({ queryKey: productKeys.tagOptions, queryFn: fetchTagOptions });

/**
 * Adds a name to the transaction tags at once. It needs the settings right; without it (or on any
 * other refusal) the name stays on the form and is created when the product is saved, so there is
 * nothing to report.
 */
export const useCreateTagOption = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTagOption,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.tagOptions });
      queryClient.invalidateQueries({ queryKey: ['settings', 'tags'] });
    },
  });
};

/** All postable accounts, or only the sales or purchase ones when a type is given. */
export const useAccountOptions = (type?: AccountListType) =>
  useQuery({
    queryKey: [...productKeys.accounts, type ?? 'all'],
    queryFn: () => fetchAccountOptions(type),
    staleTime: 5 * 60_000,
  });

export const useProductAccountCategories = () =>
  useQuery({
    queryKey: productKeys.accountCategories,
    queryFn: fetchProductAccountCategories,
    staleTime: 5 * 60_000,
  });

/* ---------- Mutations ---------- */

export const useSaveProduct = (id?: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: ProductFormValues) =>
      id ? updateProduct(id, values) : createProduct(values),
    onSuccess: (product) => {
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      // Saving may have created tags; the tag settings page must see them.
      queryClient.invalidateQueries({ queryKey: ['settings', 'tags'] });
      notifySuccess(
        id
          ? tp('notify.productUpdated', { name: product.name })
          : tp('notify.productCreated', { name: product.name })
      );
    },
    onError: (error) => notifyError(error, tp('notify.productSaveFailed')),
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: productKeys.all });
      notifySuccess(tp('notify.productDeleted'));
    },
    onError: (error) => notifyError(error, tp('notify.productDeleteFailed')),
  });
};

const useMasterDataMutations = <T>(
  key: readonly string[],
  create: (input: MasterDataInput) => Promise<T>,
  update: (id: string, input: MasterDataInput) => Promise<T>,
  remove: (id: string) => Promise<void>,
  labelKey: 'notify.categoryLabel' | 'notify.unitLabel'
) => {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: key });
    queryClient.invalidateQueries({ queryKey: productKeys.all });
  };
  const createMutation = useMutation({
    mutationFn: create,
    onSuccess: () => {
      invalidate();
      notifySuccess(tp('notify.masterAdded', { label: tp(labelKey) }));
    },
    onError: (error) => notifyError(error, tp('notify.masterAddFailed', { label: tp(labelKey) })),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: MasterDataInput }) => update(id, input),
    onSuccess: () => {
      invalidate();
      notifySuccess(tp('notify.masterUpdated', { label: tp(labelKey) }));
    },
    onError: (error) =>
      notifyError(error, tp('notify.masterUpdateFailed', { label: tp(labelKey) })),
  });
  const deleteMutation = useMutation({
    mutationFn: remove,
    onSuccess: () => {
      invalidate();
      notifySuccess(tp('notify.masterDeleted', { label: tp(labelKey) }));
    },
    onError: (error) =>
      notifyError(error, tp('notify.masterDeleteFailed', { label: tp(labelKey) })),
  });
  return { createMutation, updateMutation, deleteMutation };
};

export const useCategoryMutations = () =>
  useMasterDataMutations<ProductCategory>(
    productKeys.categories,
    createCategory,
    updateCategory,
    deleteCategory,
    'notify.categoryLabel'
  );

export const useUnitMutations = () =>
  useMasterDataMutations<ProductUnit>(
    productKeys.units,
    createUnit,
    updateUnit,
    deleteUnit,
    'notify.unitLabel'
  );
