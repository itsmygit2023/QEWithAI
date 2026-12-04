import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ResultsLayout, { ResultsState } from './ResultsLayout';

const messages = { prompt: 'PROMPT', loading: 'LOADING', empty: 'EMPTY' };

function renderState(state: ResultsState) {
  render(
    <MemoryRouter>
      <ResultsLayout title="Title" subtitle="Sub" state={state} messages={messages}>
        <div>RESULT</div>
      </ResultsLayout>
    </MemoryRouter>
  );
}

describe('ResultsLayout', () => {
  it.each([
    ['prompt', 'PROMPT'],
    ['loading', 'LOADING'],
    ['empty', 'EMPTY'],
    ['error', 'Something went wrong while searching. Please try again.'],
  ] as const)('shows the message for the %s state and no results', (state, text) => {
    renderState(state);
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByText('RESULT')).toBeNull();
  });

  it('renders children when ready', () => {
    renderState('ready');
    expect(screen.getByText('RESULT')).toBeTruthy();
  });

  it('always shows the title, subtitle and a link back to search', () => {
    renderState('loading');
    expect(screen.getByText('Title')).toBeTruthy();
    expect(screen.getByText('Sub')).toBeTruthy();
    expect(screen.getByRole('link', { name: /new search/i }).getAttribute('href')).toBe('/');
  });
});
