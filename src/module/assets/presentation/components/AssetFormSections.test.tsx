import userEvent from '@testing-library/user-event';
import { useAssetForm } from '@/module/assets/presentation/hooks/useAssetForm';
import { render, screen } from '@test-utils';
import { describe, expect, it } from 'vitest';
import { AssetIdentityFields } from './AssetFormSections';

function DateHarness() {
  const form = useAssetForm();
  return (
    <>
      <AssetIdentityFields form={form} rights={{ details: true, terms: true, tags: true }} />
      <output data-testid="acquisition-date">{form.values.acquisitionDate}</output>
    </>
  );
}

describe('AssetIdentityFields acquisition date', () => {
  it('keeps November when the typed day changes from 01 to 11', async () => {
    const user = userEvent.setup();
    render(<DateHarness />);
    const input = screen.getByRole('textbox', { name: /Tanggal Akuisisi/ }) as HTMLInputElement;

    await user.clear(input);
    await user.type(input, '01/11/2026');
    await user.tab();
    expect(input).toHaveValue('01/11/2026');
    expect(screen.getByTestId('acquisition-date')).toHaveTextContent('2026-11-01');

    await user.click(input);
    input.setSelectionRange(0, 2);
    await user.keyboard('11');
    await user.tab();
    expect(input).toHaveValue('11/11/2026');
    expect(screen.getByTestId('acquisition-date')).toHaveTextContent('2026-11-11');
  });
});
