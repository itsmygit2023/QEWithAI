import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AirportSelect from './AirportSelect';

const airports = ['Chicago (ORD)', 'London (LHR)', 'New York (JFK)'];

function setup(props: Partial<React.ComponentProps<typeof AirportSelect>> = {}) {
  const onChange = vi.fn();
  render(
    <AirportSelect
      label="To"
      name="destination"
      placeholder="Select destination"
      airports={airports}
      value=""
      onChange={onChange}
      {...props}
    />
  );
  return onChange;
}

describe('AirportSelect', () => {
  it('lists every airport plus a placeholder', () => {
    setup();
    const options = screen.getAllByRole('option').map((o) => o.textContent);
    expect(options).toEqual(['Select destination', ...airports]);
  });

  it('calls onChange with the airport the user selects', async () => {
    const onChange = setup();
    await userEvent.selectOptions(screen.getByLabelText('To'), 'London (LHR)');
    expect(onChange).toHaveBeenCalledWith('London (LHR)');
  });

  it('disables the airport chosen in the paired dropdown', () => {
    setup({ disabledValue: 'New York (JFK)' });
    const jfk = screen.getByRole('option', { name: 'New York (JFK)' }) as HTMLOptionElement;
    const lhr = screen.getByRole('option', { name: 'London (LHR)' }) as HTMLOptionElement;
    expect(jfk.disabled).toBe(true);
    expect(lhr.disabled).toBe(false);
  });
});
