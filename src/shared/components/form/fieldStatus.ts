import type {TextInputProps} from '@astryxdesign/core/TextInput';
import type {FieldError} from 'react-hook-form';

/** react-hook-form error → Astryx input `status`. */
export function toFieldStatus(error: FieldError | undefined): TextInputProps['status'] {
  return error ? {type: 'error', message: error.message} : undefined;
}
