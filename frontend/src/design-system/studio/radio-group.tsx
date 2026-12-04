"use client";

import { useId } from "react";

interface RadioGroupProps<T extends string> {
  readonly legend: string;
  readonly options: readonly { value: T; label: string }[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly testId?: string;
}

/** Studio-only segmented control built on native radio inputs. Not a shared component (1.4). */
export function RadioGroup<T extends string>({
  legend,
  options,
  value,
  onChange,
  testId,
}: RadioGroupProps<T>) {
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-2" data-testid={testId}>
      <legend className="text-label-lg text-foreground mb-2">{legend}</legend>
      <div className="border-input bg-card inline-flex w-fit flex-wrap rounded-md border p-0.5">
        {options.map((option) => (
          <label
            key={option.value}
            className="text-label-lg text-muted-foreground has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-(--focus-ring-color) relative flex min-h-(--target-min) cursor-pointer items-center rounded-sm px-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => {
                onChange(option.value);
              }}
              className="absolute inset-0 cursor-pointer appearance-none rounded-sm opacity-0"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
