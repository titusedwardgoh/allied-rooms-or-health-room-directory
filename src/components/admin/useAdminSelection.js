"use client";

import { useEffect, useMemo, useState } from "react";

export default function useAdminSelection(rowIds) {
  const [selected, setSelected] = useState(() => new Set());
  const ids = useMemo(
    () => (rowIds || []).map((id) => String(id)).filter(Boolean),
    [rowIds],
  );
  const idSet = useMemo(() => new Set(ids), [ids]);

  useEffect(() => {
    setSelected((prev) => {
      let changed = false;
      const next = new Set();
      for (const id of prev) {
        if (idSet.has(id)) next.add(id);
        else changed = true;
      }
      if (!changed && next.size === prev.size) return prev;
      return next;
    });
  }, [idSet]);

  const selectedIds = useMemo(() => [...selected], [selected]);
  const allSelected = ids.length > 0 && ids.every((id) => selected.has(id));
  const someSelected = selectedIds.length > 0 && !allSelected;

  function toggle(id) {
    const key = String(id);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(ids));
  }

  function clear() {
    setSelected(new Set());
  }

  return {
    selected,
    selectedIds,
    allSelected,
    someSelected,
    toggle,
    toggleAll,
    clear,
    isSelected: (id) => selected.has(String(id)),
  };
}
