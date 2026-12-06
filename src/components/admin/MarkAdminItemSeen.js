"use client";

import { useEffect } from "react";
import { markAdminItemSeen } from "@/components/admin/useAdminSeen";

export default function MarkAdminItemSeen({ tab, id }) {
  useEffect(() => {
    markAdminItemSeen(tab, id);
  }, [tab, id]);

  return null;
}
