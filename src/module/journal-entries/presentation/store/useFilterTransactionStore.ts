import { create } from 'zustand';

interface FilterState {
  searchQuery: string;
  startDate: string | null;
  endDate: string | null;
  setSearchQuery: (query: string) => void;
  setStartDate: (date: string | null) => void;
  setEndDate: (date: string | null) => void;
  resetSelection: () => void;
}

const useFilterTransaction = create<FilterState>((set, get) => ({
  searchQuery: '',
  startDate: null,
  endDate: null,
  setSearchQuery: (query) => set({ searchQuery: query }),
  setStartDate: (date) =>
    set((state) => ({
      startDate: date,
      endDate: date && state.endDate && state.endDate < date ? null : state.endDate,
    })),
  setEndDate: (date) => {
    const { startDate } = get();
    if (date && startDate && date < startDate) return;
    set({ endDate: date });
  },
  resetSelection: () => set({ searchQuery: '', startDate: null, endDate: null }),
}));

export default useFilterTransaction;
