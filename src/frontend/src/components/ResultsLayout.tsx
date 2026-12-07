import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import LoadingSpinner from './LoadingSpinner';

export type ResultsState = 'prompt' | 'loading' | 'error' | 'empty' | 'ready';

interface Props {
  title: string;
  subtitle: string;
  state: ResultsState;
  /** Text shown for the 'prompt', 'loading' and 'empty' states. */
  messages: { prompt: string; loading: string; empty: string };
  /** Optional sort/filter controls, shown in every state except 'prompt'. */
  controls?: ReactNode;
  children: ReactNode;
}

const ERROR_MESSAGE = 'Something went wrong while searching. Please try again.';

export default function ResultsLayout({ title, subtitle, state, messages, controls, children }: Props) {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link to="/" className="text-sm text-blue-600 hover:underline">← New search</Link>
      <h1 className="text-2xl font-bold text-gray-900 mt-2">{title}</h1>
      <p className="text-sm text-gray-500 mb-6">{subtitle}</p>

      {state !== 'prompt' && controls}

      {state === 'ready' ? (
        <div className="space-y-4">{children}</div>
      ) : state === 'loading' ? (
        <LoadingSpinner label={messages.loading} />
      ) : state === 'error' ? (
        <p role="alert" className="text-red-600">{ERROR_MESSAGE}</p>
      ) : (
        <p className="text-gray-600">{messages[state]}</p>
      )}
    </div>
  );
}
