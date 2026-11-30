import { useEffect, useState } from 'react';
import { IconShoppingCart } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { PurchaseRequest } from '@/module/purchases/domain/purchaseRequest';
import { useRequests } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import {
  SourcePickerDialog,
  type SourceOption,
} from '@/module/purchases/presentation/components/shared/SourcePickerDialog';

interface NewOrderPickerDialogProps {
  opened: boolean;
  onClose: () => void;
  onPick: (requestId: string) => void;
}

/** Approved procurement requests without an order can start the manual PO/SPK flow. */
export const NewOrderPickerDialog = ({
  opened,
  onClose,
  onPick,
}: Readonly<NewOrderPickerDialogProps>) => {
  const { t } = useTranslation('purchases');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!opened) setSearch('');
  }, [opened]);

  const query = useRequests(
    { hasPO: false, page: 1, limit: 50, ...(search ? { search } : {}) },
    opened
  );
  const loading = query.isLoading || query.isFetching;
  const requests =
    loading || query.isError ? [] : (query.data?.items ?? []).filter(eligibleForNewOrder);
  const options: SourceOption[] = requests.map((request) => ({
    id: request.id,
    number: request.number,
    line: request.purpose || '—',
    sub: t('orders.reorder.newOrderPicker.approvedWithoutOrder'),
    ...(request.route === 'SINGLE'
      ? { trailing: t('orders.reorder.newOrderPicker.singleVendor') }
      : request.route === 'BIDDING'
        ? { trailing: t('orders.reorder.newOrderPicker.bidding') }
        : {}),
  }));

  const close = () => {
    setSearch('');
    onClose();
  };

  if (!opened) return null;

  return (
    <SourcePickerDialog
      opened={opened}
      onClose={close}
      icon={IconShoppingCart}
      size="min(1024px, 94vw)"
      title={t('orders.reorder.newOrderPicker.title')}
      description={t('orders.reorder.newOrderPicker.description')}
      searchPlaceholder={t('orders.reorder.newOrderPicker.search')}
      emptyText={t(
        search ? 'orders.reorder.newOrderPicker.noResults' : 'orders.reorder.newOrderPicker.empty'
      )}
      options={options}
      isLoading={loading}
      isError={query.isError}
      onSearch={setSearch}
      onPick={(id) => {
        close();
        onPick(id);
      }}
    />
  );
};

const eligibleForNewOrder = (request: PurchaseRequest): boolean =>
  request.readyForOrder && request.orders.length === 0;
