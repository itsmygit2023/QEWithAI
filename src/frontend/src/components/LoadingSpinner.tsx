interface Props {
  /** Accessible text announced to screen readers and shown beside the spinner. */
  label: string;
}

export default function LoadingSpinner({ label }: Props) {
  return (
    <div role="status" className="flex items-center gap-3 text-gray-700">
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"
      />
      <span>{label}</span>
    </div>
  );
}
