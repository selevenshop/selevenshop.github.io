"use client";

import React, { useState } from "react";

interface QuantityInputProps {
  value: number;
  onChange: (next: number) => void;
  className?: string;
}

export function QuantityInput({
  value,
  onChange,
  className = "w-8 bg-transparent text-center text-sm font-semibold text-[#1a1a1a] focus:outline-none",
}: QuantityInputProps) {
  const [draft, setDraft] = useState(String(value));

  const [previous, setPrevious] = useState(value);
  if (previous !== value) {
    setPrevious(value);
    setDraft(String(value));
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "");
    setDraft(digits);
    const num = Number(digits);
    if (digits !== "" && num >= 1) {
      onChange(num);
    }
  };

  const handleBlur = () => {
    const num = Number(draft);
    if (!draft || Number.isNaN(num) || num < 1) {
      setDraft("1");
      onChange(1);
    } else {
      setDraft(String(num));
      onChange(num);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label="Số lượng"
      value={draft}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={(e) => e.target.select()}
      className={className}
    />
  );
}
