/** Normalized error shape derived from an RFC 7807 ProblemDetails response. */
export interface AppError {
  status: number;
  title: string;
  detail?: string;
  /** Stable machine-readable code (e.g. `password.weak`) for localized messages. */
  code?: string;
  /** Per-field validation messages, when present. */
  fieldErrors?: Record<string, string[]>;
}

interface ProblemDetails {
  status?: number;
  title?: string;
  detail?: string;
  code?: string;
  errors?: Record<string, string[]>;
}

export function toAppError(status: number, body: unknown): AppError {
  const problem = (body ?? {}) as ProblemDetails;
  return {
    status: problem.status ?? status,
    title: problem.title ?? 'Error',
    detail: problem.detail,
    code: problem.code,
    fieldErrors: problem.errors,
  };
}
