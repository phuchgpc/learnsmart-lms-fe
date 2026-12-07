/**
 * Underline look for fields on the auth screens: no box and no fill, only a line under the
 * field that darkens and thickens on focus (so focus never relies on colour alone — the
 * line also gets thicker). Pass as `controlClassName` of a TextInput.
 */
export const UNDERLINE_FIELD =
  'h-12 rounded-none border-x-0 border-t-0 bg-transparent px-0 shadow-none focus-within:border-b-2';

/** The row of an InputGroup (password field + eye button): one line under both. */
export const UNDERLINE_GROUP =
  'h-12 border-b border-border-strong focus-within:border-b-2 focus-within:border-accent';

/** Same line, error state. */
export const UNDERLINE_GROUP_ERROR = 'h-12 border-b border-error focus-within:border-b-2';

/** The input inside such a row has no box of its own. */
export const UNDERLINE_BARE = 'rounded-none border-0 bg-transparent px-0 shadow-none';
