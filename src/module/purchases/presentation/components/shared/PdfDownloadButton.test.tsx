import { fireEvent, render, screen, waitFor } from '@test-utils';
import { PdfDownloadButton } from './PdfDownloadButton';

vi.mock('@/module/purchases/presentation/components/shared/saveBlob', () => ({
  saveBlob: vi.fn(),
}));

describe('PdfDownloadButton', () => {
  it('downloads the supplied PDF and names the saved file', async () => {
    const download = vi.fn().mockResolvedValue(new Blob(['pdf']));
    const { saveBlob } = await import('@/module/purchases/presentation/components/shared/saveBlob');
    render(<PdfDownloadButton label="Unduh PDF" fileName="INV-1.pdf" download={download} />);

    fireEvent.click(screen.getByRole('button', { name: 'Unduh PDF' }));

    await waitFor(() => expect(download).toHaveBeenCalledOnce());
    expect(saveBlob).toHaveBeenCalledWith(expect.any(Blob), 'INV-1.pdf');
  });
});
