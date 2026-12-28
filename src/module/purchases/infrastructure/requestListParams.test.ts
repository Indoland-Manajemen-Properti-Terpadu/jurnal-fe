import { listRequests } from '@/module/purchases/infrastructure/purchaseApi';

const apiClient = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/http/apiClient', () => ({ default: apiClient }));

describe('listRequests', () => {
  beforeEach(() => {
    apiClient.get.mockReset();
    apiClient.get.mockResolvedValue({
      data: {
        data: {
          results: [],
          page: 1,
          limit: 50,
          totalPages: 0,
          totalResults: 0,
        },
      },
    });
  });

  it('requests purchase requests without a linked PO/SPK', async () => {
    await listRequests({ hasPO: false, page: 1, limit: 50 });

    expect(apiClient.get).toHaveBeenCalledWith('/v1/purchase-requests', {
      params: { period: 'all', hasPO: false, page: 1, limit: 50 },
      timeout: 30_000,
    });
  });
});
