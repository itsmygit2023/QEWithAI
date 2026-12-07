import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SortFilter, { Control } from './SortFilter';

const controls: Control[] = [
  { kind: 'select', name: 'sort', label: 'Sort by', value: 'price', options: [{ value: 'price', label: 'Price' }, { value: 'stars', label: 'Stars' }] },
  { kind: 'number', name: 'max_price', label: 'Max price per night', value: '' },
  { kind: 'checkbox', name: 'free_cancellation', label: 'Free cancellation', value: '' },
];

describe('SortFilter (FR-5 / QWAC-6, QWAC-7, NFR-3)', () => {
  it('exposes every control by its accessible label inside a named group', () => {
    render(<SortFilter legend="Sort and filter hotels" controls={controls} onChange={vi.fn()} />);
    expect(screen.getByRole('group', { name: 'Sort and filter hotels' })).toBeTruthy();
    expect(screen.getByLabelText('Sort by')).toBeTruthy();
    expect(screen.getByLabelText('Max price per night')).toBeTruthy();
    expect(screen.getByLabelText('Free cancellation')).toBeTruthy();
  });

  it('reports changes with the control name and value', () => {
    const onChange = vi.fn();
    render(<SortFilter legend="x" controls={controls} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Sort by'), { target: { value: 'stars' } });
    fireEvent.change(screen.getByLabelText('Max price per night'), { target: { value: '120' } });
    fireEvent.click(screen.getByLabelText('Free cancellation'));
    expect(onChange).toHaveBeenCalledWith('sort', 'stars');
    expect(onChange).toHaveBeenCalledWith('max_price', '120');
    expect(onChange).toHaveBeenCalledWith('free_cancellation', 'true');
  });

  it('shows a checked checkbox when the value is true and clears it with an empty value', () => {
    const onChange = vi.fn();
    const checked: Control[] = [{ kind: 'checkbox', name: 'free_cancellation', label: 'Free cancellation', value: 'true' }];
    render(<SortFilter legend="x" controls={checked} onChange={onChange} />);
    const box = screen.getByLabelText('Free cancellation') as HTMLInputElement;
    expect(box.checked).toBe(true);
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith('free_cancellation', '');
  });

  describe('checkboxes group (QWAC-7 amenities)', () => {
    const group = (value: string): Control[] => [
      { kind: 'checkboxes', name: 'amenities', label: 'Amenities', value, options: ['WiFi', 'Breakfast included'] },
    ];

    it('renders a named fieldset with an accessible label per option', () => {
      render(<SortFilter legend="x" controls={group('')} onChange={vi.fn()} />);
      expect(screen.getByRole('group', { name: 'Amenities' })).toBeTruthy();
      expect(screen.getByLabelText('WiFi')).toBeTruthy();
      expect(screen.getByLabelText('Breakfast included')).toBeTruthy();
    });

    it('adds and removes options as a comma-separated value', () => {
      const onChange = vi.fn();
      const { unmount } = render(<SortFilter legend="x" controls={group('WiFi')} onChange={onChange} />);
      expect((screen.getByLabelText('WiFi') as HTMLInputElement).checked).toBe(true);
      fireEvent.click(screen.getByLabelText('Breakfast included'));
      expect(onChange).toHaveBeenCalledWith('amenities', 'WiFi,Breakfast included');
      fireEvent.click(screen.getByLabelText('WiFi'));
      expect(onChange).toHaveBeenCalledWith('amenities', '');
      unmount();
    });
  });
});
