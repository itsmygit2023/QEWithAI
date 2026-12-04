import { ReactNode } from 'react';

export const INPUT_CLASS =
  'w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500';

export const PRIMARY_BUTTON_CLASS =
  'w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg transition-colors';

interface Props {
  label: string;
  htmlFor: string;
  children: ReactNode;
}

export default function FormField({ label, htmlFor, children }: Props) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      {children}
    </div>
  );
}
