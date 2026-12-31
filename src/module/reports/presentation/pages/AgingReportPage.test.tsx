import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AgingReportPage from './AgingReportPage';

const getReport = vi.hoisted(() => vi.fn(() => Promise.reject(new Error('no data'))));
vi.mock('@/module/reports/infrastructure/agingReportApi', () => ({
  agingReportApi: { getReport },
}));
vi.mock('@/components/AppShellLayout', () => ({
  AppShellLayout: ({ children }: React.PropsWithChildren) => children,
}));
vi.mock('@/module/user-management', () => ({
  useMyGrants: () => ({ can: () => true, isReady: true }),
}));

describe('AgingReportPage date', () => {
  beforeEach(() => {
    getReport.mockClear();
  });

  it.each(['receivable', 'payable'] as const)(
    'reads a typed %s date as day/month/year and asks for the report once',
    async (kind) => {
      render(
        <MantineProvider>
          <QueryClientProvider client={new QueryClient()}>
            <MemoryRouter initialEntries={['/?asOf=2026-10-01']}>
              <AgingReportPage kind={kind} />
            </MemoryRouter>
          </QueryClientProvider>
        </MantineProvider>
      );
      const input = screen.getByLabelText('Per tanggal');
      const text = '05/11/2026';
      for (let end = 1; end <= text.length; end += 1) {
        fireEvent.change(input, { target: { value: text.slice(0, end) } });
      }
      fireEvent.blur(input);
      await waitFor(() => expect(getReport).toHaveBeenCalledTimes(2));
      expect(getReport).toHaveBeenLastCalledWith(
        expect.objectContaining({ kind, asOf: '2026-11-05' }),
        expect.anything()
      );
      expect(input).toHaveValue('05/11/2026');
    }
  );
});
