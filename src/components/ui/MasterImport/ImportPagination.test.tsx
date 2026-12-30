import { render, screen, userEvent } from '@test-utils';
import { describe, expect, it } from 'vitest';
import { ImportPagination } from './ImportPagination';
import { useImportPaging } from './useImportPaging';

function Preview({ count }: Readonly<{ count: number }>) {
  const { visible, paging } = useImportPaging(Array.from({ length: count }, (_, i) => i + 1));
  return (
    <>
      <ul>
        {visible.map((row) => (
          <li key={row}>baris {row}</li>
        ))}
      </ul>
      <ImportPagination {...paging} />
    </>
  );
}

describe('import preview paging', () => {
  it('stays out of the way while everything fits on one page', () => {
    render(<Preview count={10} />);

    expect(screen.queryByText(/Menampilkan/)).not.toBeInTheDocument();
  });

  it('moves between pages and goes back to the first when the page size changes', async () => {
    render(<Preview count={25} />);
    await userEvent.click(screen.getByRole('button', { name: '2' }));
    expect(screen.getByText('Menampilkan 11–20 dari 25 baris')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('textbox', { name: 'Baris per halaman' }));
    await userEvent.click(screen.getByRole('option', { name: '50', hidden: true }));

    expect(screen.getByText('Menampilkan 1–25 dari 25 baris')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(25);
  });
});
