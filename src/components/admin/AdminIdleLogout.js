"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { signOutAdmin } from "@/app/admin/actions";

export const ADMIN_IDLE_MS = 30 * 60 * 1000;

const LOGIN_PATH = "/admin/login";
const ACTIVITY_EVENTS = [
  "mousedown",
  "mousemove",
  "keydown",
  "scroll",
  "touchstart",
  "click",
];

export default function AdminIdleLogout() {
  const pathname = usePathname();
  const lastActiveRef = useRef(Date.now());
  const signingOutRef = useRef(false);

  useEffect(() => {
    if (pathname === LOGIN_PATH) return undefined;

    lastActiveRef.current = Date.now();
    signingOutRef.current = false;

    function markActive() {
      lastActiveRef.current = Date.now();
    }

    function logoutIfIdle() {
      if (signingOutRef.current) return;
      if (Date.now() - lastActiveRef.current < ADMIN_IDLE_MS) return;
      signingOutRef.current = true;
      signOutAdmin("idle");
    }

    const interval = setInterval(logoutIfIdle, 15000);
    document.addEventListener("visibilitychange", logoutIfIdle);
    window.addEventListener("focus", logoutIfIdle);
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, markActive, { passive: true });
    }

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", logoutIfIdle);
      window.removeEventListener("focus", logoutIfIdle);
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, markActive);
      }
    };
  }, [pathname]);

  return null;
}
