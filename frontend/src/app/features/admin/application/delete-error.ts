import { AppError } from '../../../core/errors/app-error';
import { TranslationKey } from '../../../core/i18n/es';

const KEYS_BY_CODE: Record<string, TranslationKey> = {
  'category.has_products': 'admin.delete.error.categoryHasProducts',
};

/** Spanish message key for a failed delete, from the backend code, then the HTTP status. */
export function deleteErrorKey(error: AppError): TranslationKey {
  const byCode = error.code ? KEYS_BY_CODE[error.code] : undefined;
  if (byCode) {
    return byCode;
  }
  if (error.status === 404) {
    return 'admin.delete.error.notFound';
  }
  if (error.status === 409) {
    return 'admin.delete.error.conflict';
  }
  if (error.status === 401 || error.status === 403) {
    return 'admin.delete.error.unauthorized';
  }
  return 'admin.delete.error.generic';
}
