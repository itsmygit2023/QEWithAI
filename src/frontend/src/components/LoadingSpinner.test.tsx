import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import LoadingSpinner from './LoadingSpinner';

describe('LoadingSpinner (NFR-3)', () => {
  it('exposes the label through a status role', () => {
    render(<LoadingSpinner label="Searching flights…" />);
    expect(screen.getByRole('status').textContent).toContain('Searching flights…');
  });
});
