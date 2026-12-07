"use client";

import { useEffect, useRef } from "react";

const BOX_CLASS =
  "size-4 cursor-pointer rounded border-stone-300 accent-[#0f4c45]";

export default function AdminCheckbox({
  checked,
  indeterminate = false,
  onChange,
  label,
}) {
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={label}
      className={BOX_CLASS}
      onClick={(event) => event.stopPropagation()}
    />
  );
}
