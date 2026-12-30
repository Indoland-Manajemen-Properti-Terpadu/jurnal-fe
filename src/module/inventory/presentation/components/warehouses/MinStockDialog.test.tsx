import { render, screen, userEvent } from '@test-utils';
import type { WarehouseStockItem } from '@/module/inventory/domain/warehouse';
import { MinStockDialog } from './MinStockDialog';

const item = { name: 'Kertas A4', unit: 'rim', minQty: 0 } as WarehouseStockItem;

describe('MinStockDialog', () => {
  it.each([
    ['10.000', 10000],
    ['2,5', 2.5],
  ])('saves a typed %s as %d', async (typed, saved) => {
    const onSave = vi.fn();
    render(
      <MinStockDialog
        item={item}
        warehouseName="Gudang Utama"
        saving={false}
        onSave={onSave}
        onClose={vi.fn()}
      />
    );
    const field = await screen.findByRole('textbox');

    await userEvent.clear(field);
    await userEvent.type(field, typed);
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));

    expect(onSave).toHaveBeenCalledWith(saved);
  });
});
