import { fireEvent, render, screen, waitFor } from '@test-utils';
import { emptyBillForm } from '@/module/purchases/domain/billForm';
import { BillAdditionalFields } from './BillAdditionalFields';

const { createTag } = vi.hoisted(() => ({ createTag: vi.fn() }));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  useTagOptions: () => ({ data: [{ id: 'existing', name: 'Operasional' }], isLoading: false }),
}));
vi.mock('@/module/purchases/presentation/hooks/usePurchaseMutations', () => ({
  useCreatePurchaseTag: () => ({ mutateAsync: createTag, isPending: false }),
}));

describe('BillAdditionalFields', () => {
  it('shows plain optional-field labels and selects a newly created tag', async () => {
    createTag.mockResolvedValue('new-tag');
    const onChange = vi.fn();
    render(
      <BillAdditionalFields
        source="RECEIPT"
        values={emptyBillForm('2026-12-09')}
        onChange={onChange}
      />
    );

    expect(screen.getByText('Tag')).toBeInTheDocument();
    expect(screen.getByText('Catatan')).toBeInTheDocument();
    expect(screen.queryByText(/opsional/)).not.toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Tambah tag baru'), {
      target: { value: 'Proyek A' },
    });
    fireEvent.click(screen.getByLabelText('Tambah tag'));

    expect(createTag).toHaveBeenCalledWith('Proyek A');
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('tagIds', ['new-tag']));
  });
});
