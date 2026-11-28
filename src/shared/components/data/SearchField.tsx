import {useEffect, useState} from 'react';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Search} from 'lucide-react';
import {useDebouncedValue} from '@/shared/hooks/useDebouncedValue';

export interface SearchFieldProps {
  label: string;
  placeholder?: string;
  /** Committed value (e.g. from the URL). */
  value: string | undefined;
  /** Called after typing pauses. */
  onChange: (value: string | undefined) => void;
  width?: number | string;
}

/** Search box that commits after the user stops typing (one request per pause). */
export function SearchField({label, placeholder, value, onChange, width = 320}: SearchFieldProps) {
  const [text, setText] = useState(value ?? '');
  const debounced = useDebouncedValue(text.trim(), 300);

  // Follow outside changes (back navigation, "clear filters").
  const [committed, setCommitted] = useState(value);
  if (value !== committed) {
    setCommitted(value);
    setText(value ?? '');
  }

  useEffect(() => {
    if (debounced !== (value ?? '')) onChange(debounced || undefined);
    // value/onChange intentionally omitted: commit only when the typed text settles
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <TextInput
      type="search"
      label={label}
      isLabelHidden
      placeholder={placeholder}
      startIcon={Search}
      hasClear
      value={text}
      onChange={setText}
      width={width}
    />
  );
}
