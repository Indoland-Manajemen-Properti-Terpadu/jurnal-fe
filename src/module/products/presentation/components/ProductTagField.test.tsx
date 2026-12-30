import { useForm } from '@mantine/form';
import { fireEvent } from '@testing-library/react';
import { render, screen } from '@test-utils';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProductFormApi } from '@/module/products/presentation/hooks/useProductForm';
import { ProductTagField } from './ProductTagField';

const create = vi.hoisted(() => vi.fn());
const options = vi.hoisted(() => ({ current: { data: [] as unknown[] | undefined } }));

vi.mock('@/module/products/presentation/hooks/useProductQueries', () => ({
  useTagOptions: () => options.current,
  useCreateTagOption: () => ({ mutate: create }),
}));

const onSubmit = vi.fn();

function Harness({ tags = [] }: Readonly<{ tags?: string[] }>) {
  const form = useForm({ initialValues: { tags } });
  return (
    <form onSubmit={form.onSubmit(onSubmit)}>
      <ProductTagField form={form as unknown as ProductFormApi} />
      <button type="submit">Simpan</button>
    </form>
  );
}

const field = () => screen.getByRole('textbox', { name: 'Tag' });
const save = () => userEvent.click(screen.getByRole('button', { name: 'Simpan' }));

describe('ProductTagField', () => {
  beforeEach(() => {
    onSubmit.mockClear();
    create.mockClear();
    options.current = { data: [{ id: '1', name: 'Listrik', color: null }] };
  });

  it('shows the saved tags and lets one be taken off', async () => {
    const { container } = render(<Harness tags={['Listrik', 'Rutin']} />);
    expect(screen.getByText('Rutin')).toBeInTheDocument();
    // Mantine's remove buttons are hidden from assistive technology; Backspace drops the last tag.
    await userEvent.type(field(), '{Backspace}');
    await save();
    expect(onSubmit.mock.calls[0][0]).toEqual({ tags: ['Listrik'] });
    expect(container).not.toHaveTextContent('Rutin');
  });

  it('keeps one tag when the same name is typed in another case', async () => {
    render(<Harness tags={['Listrik']} />);
    await userEvent.type(field(), '  listrik {Enter}');
    await save();
    expect(onSubmit.mock.calls[0][0]).toEqual({ tags: ['Listrik'] });
  });

  it('takes the saved spelling, splits on commas and keeps text left unconfirmed', async () => {
    render(<Harness />);
    await userEvent.type(field(), 'listrik,Air');
    await save();
    expect(onSubmit.mock.calls[0][0]).toEqual({ tags: ['Listrik', 'Air'] });
  });

  it('does not save the product when Enter is pressed on an empty field', async () => {
    render(<Harness />);
    await userEvent.type(field(), '{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('adds a new tag from the box under the list, also with the button', async () => {
    render(<Harness tags={['Listrik']} />);
    await userEvent.click(field());
    const add = await screen.findByPlaceholderText('Tambah tag baru');
    await userEvent.type(add, 'Air{Enter}');
    await userEvent.type(add, 'Gas');
    await userEvent.click(screen.getByRole('button', { name: 'Tambah tag baru', hidden: true }));
    expect(onSubmit).not.toHaveBeenCalled();
    await save();
    expect(onSubmit.mock.calls[0][0]).toEqual({ tags: ['Listrik', 'Air', 'Gas'] });
  });

  it('lets the new-tag box take the focus on a click', async () => {
    render(<Harness />);
    await userEvent.click(field());
    const add = await screen.findByPlaceholderText('Tambah tag baru');
    // The list swallows mouse presses to keep the main field focused; this box must not.
    expect(fireEvent.mouseDown(add)).toBe(true);
    await userEvent.click(add);
    expect(add).toHaveFocus();
  });

  it('picks and drops a saved tag from the list', async () => {
    render(<Harness />);
    await userEvent.click(field());
    await userEvent.click(await screen.findByRole('option', { name: 'Listrik', hidden: true }));
    await save();
    expect(onSubmit.mock.calls[0][0]).toEqual({ tags: ['Listrik'] });
  });

  it('saves a new name to the tag list as soon as it is confirmed', async () => {
    render(<Harness />);
    await userEvent.type(field(), 'Air{Enter}');
    await userEvent.click(field());
    await userEvent.type(await screen.findByPlaceholderText('Tambah tag baru'), 'Gas{Enter}');
    expect(create.mock.calls).toEqual([['Air'], ['Gas']]);
  });

  it('does not create a tag that already exists or was only left in the field', async () => {
    render(<Harness />);
    await userEvent.type(field(), 'listrik{Enter}');
    await userEvent.type(field(), 'Setengah ketik');
    await save();
    expect(create).not.toHaveBeenCalled();
  });

  it('keeps the saved tags when the tag list cannot be loaded', async () => {
    options.current = { data: undefined };
    render(<Harness tags={['Rutin']} />);
    await save();
    expect(onSubmit.mock.calls[0][0]).toEqual({ tags: ['Rutin'] });
  });
});
