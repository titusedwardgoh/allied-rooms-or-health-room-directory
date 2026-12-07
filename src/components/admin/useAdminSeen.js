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

const SEEN_EVENT = "alliedrooms-admin-seen";

function persistSeen(next, changed) {
  if (!changed) return next;
  writeSeen(next);
  window.dispatchEvent(new Event(SEEN_EVENT));
  return next;
}

export function markAdminItemSeen(tab, id) {
  return markAdminItemsSeen(tab, [id]);
}

export function markAdminItemsSeen(tab, ids) {
  if (!SEEN_TABS.includes(tab)) return null;
  const stored = normalize(readSeen());
  const nextTab = { ...stored[tab] };
  let changed = false;
  for (const id of ids || []) {
    const key = String(id || "").trim();
    if (!key || nextTab[key]) continue;
    nextTab[key] = true;
    changed = true;
  }
  return persistSeen({ ...stored, [tab]: nextTab }, changed);
}

export function markAdminItemsUnseen(tab, ids) {
  if (!SEEN_TABS.includes(tab)) return null;
  const stored = normalize(readSeen());
  const nextTab = { ...stored[tab] };
  let changed = false;
  for (const id of ids || []) {
    const key = String(id || "").trim();
    if (!key || !nextTab[key]) continue;
    delete nextTab[key];
    changed = true;
  }
  return persistSeen({ ...stored, [tab]: nextTab }, changed);
}

export function useAdminSeen() {
  const [seen, setSeen] = useState(emptySeen);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    function sync() {
      setSeen(normalize(readSeen()));
      setReady(true);
    }
    sync();
    window.addEventListener(SEEN_EVENT, sync);
    return () => window.removeEventListener(SEEN_EVENT, sync);
  }, []);

  const markSeen = useCallback((tab, id) => {
    const next = markAdminItemsSeen(tab, [id]);
    if (next) setSeen(next);
  }, []);

  const markSeenMany = useCallback((tab, ids) => {
    const next = markAdminItemsSeen(tab, ids);
    if (next) setSeen(next);
  }, []);

  const markUnseenMany = useCallback((tab, ids) => {
    const next = markAdminItemsUnseen(tab, ids);
    if (next) setSeen(next);
  }, []);

  return { seen, ready, markSeen, markSeenMany, markUnseenMany };
}
