"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "alliedrooms-admin-seen-ids";

export const SEEN_TABS = [
  "rooms",
  "inquiries",
  "contact",
  "alerts",
  "outreach",
];

function emptySeen() {
  return {
    rooms: {},
    inquiries: {},
    contact: {},
    alerts: {},
    outreach: {},
  };
}

function readSeen() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeSeen(value) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

function normalize(stored) {
  const next = emptySeen();
  for (const tab of SEEN_TABS) {
    const value = stored[tab];
    if (Array.isArray(value)) {
      next[tab] = Object.fromEntries(
        value.filter(Boolean).map((id) => [String(id), true]),
      );
    } else if (value && typeof value === "object") {
      next[tab] = Object.fromEntries(
        Object.keys(value)
          .filter((id) => value[id])
          .map((id) => [String(id), true]),
      );
    }
  }
  return next;
}

export function leadSeenTab(lead) {
  if (lead?.kind === "alert") return "alerts";
  if (lead?.source === "listing") return "inquiries";
  return "contact";
}

export function isItemUnseen(seen, tab, id) {
  if (!id || !seen) return false;
  return !seen[tab]?.[String(id)];
}

export function isLeadUnseen(lead, seen) {
  if (!lead) return false;
  return isItemUnseen(seen, leadSeenTab(lead), lead.id);
}

export function countUnseen(ids, seenMap) {
  if (!Array.isArray(ids)) return 0;
  const seen = seenMap || {};
  return ids.filter((id) => id && !seen[String(id)]).length;
}

export function markAdminItemSeen(tab, id) {
  if (!id || !SEEN_TABS.includes(tab)) return null;
  const key = String(id);
  const stored = normalize(readSeen());
  if (stored[tab][key]) return stored;
  const next = {
    ...stored,
    [tab]: { ...stored[tab], [key]: true },
  };
  writeSeen(next);
  return next;
}

export function useAdminSeen() {
  const [seen, setSeen] = useState(emptySeen);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSeen(normalize(readSeen()));
    setReady(true);
  }, []);

  const markSeen = useCallback((tab, id) => {
    const next = markAdminItemSeen(tab, id);
    if (next) setSeen(next);
  }, []);

  return { seen, ready, markSeen };
}
