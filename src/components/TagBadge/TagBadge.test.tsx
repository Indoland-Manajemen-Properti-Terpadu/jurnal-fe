import { render, screen } from '@test-utils';
import { describe, expect, it } from 'vitest';
import { TagBadges } from './TagBadge';

describe('TagBadges', () => {
  it('shows every tag name', () => {
    render(
      <TagBadges
        tags={[
          { id: '1', name: 'Listrik', color: '#10B981' },
          { id: '2', name: 'Rutin' },
        ]}
      />
    );
    expect(screen.getByText('Listrik')).toBeInTheDocument();
    expect(screen.getByText('Rutin')).toBeInTheDocument();
  });

  it('shows nothing without tags', () => {
    const { container } = render(<TagBadges tags={[]} />);
    expect(container.querySelector('.mantine-Badge-root')).toBeNull();
  });
});
