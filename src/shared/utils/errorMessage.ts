import {content} from '@/content/vi';
import {isApiError, NetworkError} from '@/lib/api/errors';

/** One sentence to show for a failed request (the server's translated message when present). */
export function getErrorMessage(error: unknown): string {
  if (error instanceof NetworkError) return content.errors.network.description;
  if (isApiError(error)) return error.message;
  return content.errors.generic.description;
}
