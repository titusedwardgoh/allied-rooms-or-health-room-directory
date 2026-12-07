"use client";

import Link from "next/link";
import {
  Bell,
  Building2,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
} from "lucide-react";
import { signOutAdmin } from "@/app/admin/actions";
import { adminLeadsHref } from "@/app/admin/lead-utils";

const NAV = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "rooms", label: "Rooms", icon: Building2 },
  { id: "inquiries", label: "Clinician inquiries", icon: Inbox },
  { id: "contact", label: "Contact page", icon: Mail },
  { id: "alerts", label: "Suburb inquiries", icon: Bell },
  { id: "outreach", label: "Outreach", icon: Megaphone },
];

const LINK_BASE =
  "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition";

export default function AdminSidebar({
  tab,
  filters,
  userEmail,
  inquiryCount,
  contactCount,
  alertCount,
  roomCount,
  outreachCount,
  onNavigate,
}) {
  const counts = {
    inquiries: inquiryCount,
    contact: contactCount,
    alerts: alertCount,
    rooms: roomCount,
    outreach: outreachCount,
  };

  return (
    <div className="flex h-full flex-col">
      <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-stone-400">
        Main
      </p>
      <nav className="mt-2 flex flex-col gap-1" aria-label="Admin sections">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          const count = counts[item.id];
          return (
            <Link
              key={item.id}
              href={adminLeadsHref(filters, { tab: item.id })}
              scroll={false}
              onClick={() => onNavigate?.(item.id)}
              aria-current={active ? "page" : undefined}
              className={`${LINK_BASE} ${
                active
                  ? "bg-[#0f4c45]/10 font-semibold text-[#0f4c45]"
                  : "font-medium text-stone-600 hover:bg-stone-50 hover:text-stone-900"
              }`}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
              {typeof count === "number" && count > 0 ? (
                <span
                  className="rounded-full bg-[#0f4c45] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white"
                  aria-label={`${count} new`}
                >
                  {count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-stone-100 pt-4">
        {userEmail ? (
          <p className="truncate px-3 text-xs text-stone-500" title={userEmail}>
            {userEmail}
          </p>
        ) : null}
        <form action={signOutAdmin} className="mt-2">
          <button
            type="submit"
            className={`${LINK_BASE} w-full font-medium text-stone-600 hover:bg-stone-50 hover:text-stone-900`}
          >
            <LogOut className="size-4 shrink-0" aria-hidden="true" />
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
