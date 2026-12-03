"use client";

import { SearchLine } from "@gearbox-protocol/ui-kit";

export interface SearchBarProps {
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  size?: string;
  theme?: "light" | "dark" | "deep-light";
  value?: string;
}

/** ui-kit 3's SearchBar over ui-kit 4's SearchLine, which takes a search state object. */
export function SearchBar({ onChange, placeholder, className, theme, value = "" }: SearchBarProps) {
  return (
    <SearchLine
      className={className}
      placeholder={placeholder}
      theme={theme}
      searchState={{
        value,
        handleInput: (ev) => onChange?.(ev.target.value),
        handleSubmit: (ev) => ev.preventDefault(),
      }}
    />
  );
}
