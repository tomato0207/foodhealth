"use client";

import { useState } from "react";

/** Why `value` can't be used: empty, or outside [min, max]. null when it's fine. */
export function numberError(
  value: number,
  { min, max, minExclusive }: { min?: number; max?: number; minExclusive?: boolean }
): string | null {
  if (!Number.isFinite(value)) return "無效:請輸入數值";
  if (min !== undefined && (minExclusive ? value <= min : value < min)) {
    return max !== undefined ? `無效:需介於 ${min}–${max}` : minExclusive ? `無效:需大於 ${min}` : `無效:不可小於 ${min}`;
  }
  if (max !== undefined && value > max) {
    return min !== undefined ? `無效:需介於 ${min}–${max}` : `無效:不可大於 ${max}`;
  }
  return null;
}

interface NumberInputProps {
  value: number;
  /** NaN while the field is empty */
  onChange: (value: number) => void;
  decimal?: boolean;
  min?: number;
  max?: number;
  minExclusive?: boolean;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Number field that's comfortable on a phone: shows the numeric keypad, can be
 * cleared and retyped (an input bound to Number(value) snaps back to 0), selects
 * its contents on focus, and says 「無效」 under itself when empty or out of range.
 */
export default function NumberInput({
  value,
  onChange,
  decimal = false,
  min,
  max,
  minExclusive,
  placeholder,
  disabled,
  className = "",
}: NumberInputProps) {
  const [text, setText] = useState(Number.isFinite(value) ? String(value) : "");
  // follow changes made from outside (e.g. nutrients rescaled after the quantity changes)
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue && !(Number.isNaN(value) && Number.isNaN(lastValue))) {
    setLastValue(value);
    if (Number(text) !== value || text === "") {
      setText(Number.isFinite(value) ? String(Math.round(value * 100) / 100) : "");
    }
  }

  const error = disabled ? null : numberError(value, { min, max, minExclusive });

  return (
    <span className="flex flex-col gap-0.5">
      <input
        type="text"
        inputMode={decimal ? "decimal" : "numeric"}
        autoComplete="off"
        placeholder={placeholder}
        value={text}
        disabled={disabled}
        aria-invalid={error !== null}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          // digits and at most one decimal point; some keyboards type a comma instead
          const next = e.target.value.replace(",", ".");
          if (!(decimal ? /^\d*\.?\d*$/ : /^\d*$/).test(next)) return;
          const parsed = next === "" || next === "." ? NaN : Number(next);
          setText(next);
          setLastValue(parsed);
          onChange(parsed);
        }}
        className={`rounded-lg border bg-white focus:outline-none focus:ring-2 disabled:opacity-60 ${
          error
            ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
            : "border-gray-200 focus:border-emerald-500 focus:ring-emerald-500/20"
        } ${className}`}
      />
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}
