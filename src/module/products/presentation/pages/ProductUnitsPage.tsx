import { IconRuler } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { MasterImportMenu } from '@/components/ui/MasterImport/MasterImportMenu';
import { PRODUCTS_MENU_ID, useMenuRight } from '@/module/profile';
import { MasterDataPanel } from '@/module/products/presentation/components/MasterDataPanel';
import {
  useProductImport,
  useUnits,
  useUnitMutations,
} from '@/module/products/presentation/hooks/useProductQueries';
import { ProductMasterDataFrame } from './ProductMasterDataFrame';

/** Settings-like master list of the product catalog: units. */
export function ProductUnitsPage() {
  const { t } = useTranslation('products');
  const canCreate = useMenuRight(PRODUCTS_MENU_ID, 'create');
  const canRead = useMenuRight(PRODUCTS_MENU_ID, 'read');
  const query = useUnits();
  const { createMutation, updateMutation, deleteMutation } = useUnitMutations();
  const unitImport = useProductImport('units');

  return (
    <ProductMasterDataFrame
      icon={IconRuler}
      title={t('masterData.unitsTitle')}
      description={t('masterData.unitsDescription')}
      isFetching={query.isFetching}
      onRefresh={() => query.refetch()}
    >
      <MasterDataPanel
        icon={IconRuler}
        entityLabel={t('masterData.unit')}
        helperText={t('masterData.unitHelper')}
        namePlaceholder={t('masterData.unitPlaceholder')}
        items={query.data?.items ?? []}
        isLoading={query.isLoading}
        isCreating={createMutation.isPending}
        isUpdating={updateMutation.isPending}
        isDeleting={deleteMutation.isPending}
        onCreate={(input) => createMutation.mutateAsync(input)}
        onUpdate={(id, input) => updateMutation.mutateAsync({ id, input })}
        onDelete={(id) => deleteMutation.mutateAsync(id)}
        canCreate={canCreate}
        renderCreateAction={(openCreate) => (
          <MasterImportMenu
            addLabel={t('masterData.add', { entity: t('masterData.unit') })}
            importTitle={t('importTitles.units')}
            canCreate={canCreate}
            canRead={canRead}
            onAddOne={openCreate}
            {...unitImport}
          />
        )}
      />
    </ProductMasterDataFrame>
  );
}

export default ProductUnitsPage;
