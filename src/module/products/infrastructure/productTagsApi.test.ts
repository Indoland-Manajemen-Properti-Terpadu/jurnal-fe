import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProductFormValues } from '@/module/products/domain/product';
import { toInitialValues } from '@/module/products/domain/productRules';
import { createProduct, fetchProducts, fetchTagOptions, updateProduct } from './productApi';
import { mapProduct } from './productMapper';

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }));

vi.mock('@/lib/http/apiClient', () => ({ default: http }));

const values: ProductFormValues = {
  ...toInitialValues(),
  name: 'Jasa',
  tags: ['Listrik', 'Rutin'],
};
const saved = { data: { data: { id: 'p' } } };
const page = (data: unknown[], totalPages = 1) => ({
  data: { data: { data, pagination: { total: data.length, page: 1, limit: 100, totalPages } } },
});

describe('product tags over the API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('maps tags, and none when the product has no tags', () => {
    expect(mapProduct({ id: 'p' }).tags).toEqual([]);
    expect(mapProduct({ id: 'p', tags: [{ id: 't', name: 'Air', color: '#000' }] }).tags).toEqual([
      { id: 't', name: 'Air', color: '#000' },
    ]);
  });

  it('starts an edit with the saved tag names', () => {
    const product = mapProduct({ id: 'p', tags: [{ id: 't', name: 'Air' }] });
    expect(toInitialValues(product).tags).toEqual(['Air']);
  });

  it('sends the tag names as a JSON array, also when empty', async () => {
    http.post.mockResolvedValue(saved);
    http.put.mockResolvedValue(saved);
    await createProduct(values);
    expect(http.post.mock.calls[0][1].get('tags')).toBe('["Listrik","Rutin"]');
    await updateProduct('p', { ...values, tags: [] });
    expect(http.put.mock.calls[0][1].get('tags')).toBe('[]');
  });

  it('filters by repeated tag parameters and omits an empty filter', async () => {
    http.get.mockResolvedValue(page([]));
    await fetchProducts({ page: 1, limit: 10, tag: ['a', 'b'] });
    expect(http.get.mock.calls[0][1]).toEqual({
      params: { page: 1, limit: 10, tag: ['a', 'b'], search: undefined },
      paramsSerializer: { indexes: null },
    });
    await fetchProducts({ page: 1, limit: 10, tag: [] });
    expect(http.get.mock.calls[1][1].params.tag).toBeUndefined();
  });

  it('reads every page of tag options', async () => {
    http.get
      .mockResolvedValueOnce(page([{ id: '1', name: 'Air' }], 2))
      .mockResolvedValueOnce(page([{ id: '2', name: 'Gas', color: '#111' }], 2));
    await expect(fetchTagOptions()).resolves.toEqual([
      { id: '1', name: 'Air', color: null },
      { id: '2', name: 'Gas', color: '#111' },
    ]);
    expect(http.get).toHaveBeenNthCalledWith(2, '/v1/tags', { params: { page: 2, limit: 100 } });
  });
});
