import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { isApiError } from "./api";

/**
 * Puts the server's field errors (problem `errors[]`) under the matching form fields.
 * Returns true when at least one field error was shown.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  if (!isApiError(error)) return false;
  let applied = false;
  for (const fieldError of error.errors) {
    const field = fields.find((f) => f === fieldError.field);
    if (field) {
      setError(field, { type: "server", message: fieldError.message });
      applied = true;
    }
  }
  return applied;
}
