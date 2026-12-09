import { useId, type ComponentProps } from "react";

type Props = ComponentProps<"input"> & { label: string; error?: string };

/** A labelled input with its error message linked for screen readers. */
export function TextField({ label, error, id, className, ...props }: Props) {
  const generated = useId();
  const inputId = id ?? generated;
  const errorId = `${inputId}-error`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`rounded-lg border border-gray-300 px-3 py-2 aria-invalid:border-danger ${className ?? ""}`}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
