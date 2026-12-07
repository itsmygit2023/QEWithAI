import FormField, { INPUT_CLASS } from './FormField';

interface Option { value: string; label: string }

export type Control =
  | { kind: 'select'; name: string; label: string; value: string; options: Option[] }
  | { kind: 'number'; name: string; label: string; value: string }
  | { kind: 'checkbox'; name: string; label: string; value: string }
  /** Multi-select group; `value` is a comma-separated list of selected options. */
  | { kind: 'checkboxes'; name: string; label: string; value: string; options: string[] };

interface Props {
  /** Accessible name for the control group. */
  legend: string;
  controls: Control[];
  onChange: (name: string, value: string) => void;
}

/** Toggles `option` in a comma-separated list, returning the new list ('' when empty). */
function toggleListValue(list: string, option: string, on: boolean): string {
  const items = list.split(',').filter(Boolean).filter((i) => i !== option);
  return (on ? [...items, option] : items).join(',');
}

function renderCheckboxes(control: Extract<Control, { kind: 'checkboxes' }>, onChange: Props['onChange']) {
  const selected = control.value.split(',').filter(Boolean);
  return (
    <fieldset key={`sf-${control.name}`} className="pb-1">
      <legend className="text-sm font-medium text-gray-700 mb-1">{control.label}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {control.options.map((option) => {
          const id = `sf-${control.name}-${option.replace(/\s+/g, '-')}`;
          return (
            <label key={id} htmlFor={id} className="flex items-center gap-2 text-sm text-gray-700">
              <input
                id={id}
                type="checkbox"
                checked={selected.includes(option)}
                onChange={(e) => onChange(control.name, toggleListValue(control.value, option, e.target.checked))}
              />
              {option}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function renderControl(control: Control, onChange: Props['onChange']) {
  const id = `sf-${control.name}`;
  if (control.kind === 'checkboxes') return renderCheckboxes(control, onChange);
  if (control.kind === 'checkbox') {
    return (
      <label key={id} htmlFor={id} className="flex items-center gap-2 text-sm text-gray-700 pb-2.5">
        <input
          id={id}
          type="checkbox"
          checked={control.value === 'true'}
          onChange={(e) => onChange(control.name, e.target.checked ? 'true' : '')}
        />
        {control.label}
      </label>
    );
  }
  return (
    <FormField key={id} label={control.label} htmlFor={id}>
      {control.kind === 'select' ? (
        <select id={id} value={control.value} onChange={(e) => onChange(control.name, e.target.value)} className={INPUT_CLASS}>
          {control.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : (
        <input
          id={id}
          type="number"
          min="1"
          inputMode="decimal"
          value={control.value}
          onChange={(e) => onChange(control.name, e.target.value)}
          className={INPUT_CLASS}
        />
      )}
    </FormField>
  );
}

/** Sort and filter controls for results pages (FR-5). Stateless: values live in the URL. */
export default function SortFilter({ legend, controls, onChange }: Props) {
  return (
    <fieldset className="flex flex-wrap items-end gap-4 mb-6">
      <legend className="sr-only">{legend}</legend>
      {controls.map((c) => renderControl(c, onChange))}
    </fieldset>
  );
}
