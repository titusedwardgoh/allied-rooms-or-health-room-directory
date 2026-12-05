"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, X } from "lucide-react";
import Logo from "@/components/Logo";
import { useListingFlow } from "@/components/ListingFlow";

const PAGE_LINKS = [
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

const RESOURCE_LINKS = [
  {
    href: "/tools/sessional-room-calculator",
    label: "Sessional Room Budget Calculator",
  },
  {
    href: "/tools/sublease-revenue-calculator",
    label: "Sublease Revenue Calculator",
  },
  {
    href: "/resources/private-practice-launch-checklist-vic",
    label: "Private Practice Launch Checklist (VIC)",
  },
];

const MENU_LINKS = [
  { href: "/rooms", label: "Find a Room" },
  { href: "/list-a-room", label: "List a Room" },
  ...PAGE_LINKS,
];

function resourceActive(pathname) {
  return RESOURCE_LINKS.some((link) => pathname === link.href);
}

function pageLinkClass(active) {
  return `rounded-full px-[0.825rem] py-[0.4125rem] text-[0.9625rem] font-semibold transition ${
    active
      ? "bg-stone-200/70 text-stone-900"
      : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
  }`;
}

export default function SiteHeader() {
  const pathname = usePathname();
  const draftPreview = useListingFlow();
  const listingFlow =
    pathname === "/list-a-room/new" ||
    (/^\/rooms\/[^/]+$/.test(pathname) && draftPreview);
  const [entered, setEntered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const resourcesRef = useRef(null);

  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setResourcesOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!resourcesOpen) return undefined;
    function onPointerDown(event) {
      if (!resourcesRef.current?.contains(event.target)) {
        setResourcesOpen(false);
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setResourcesOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [resourcesOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    function onKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setResourcesOpen(false);
      }
    }
    function onResize() {
      if (window.matchMedia("(min-width: 640px)").matches) setMenuOpen(false);
    }

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={entered ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 z-50"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 border-b border-stone-200/80 bg-stone-50/80 backdrop-blur-md"
        />
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-6 sm:h-[4.8rem] sm:px-8 2xl:max-w-page min-[1720px]:!max-w-[106rem]">
          <div className="flex min-w-0 items-center gap-5 sm:gap-7">
            <Logo
              priority
              className="h-9 sm:h-[2.7rem]"
              wordmarkClassName="hidden sm:inline sm:text-[1.35rem]"
              linkClassName="sm:gap-3"
            />
            {listingFlow ? null : (
              <nav className="hidden items-center gap-2 sm:flex lg:gap-5" aria-label="About, FAQ, resources and contact">
                {PAGE_LINKS.slice(0, 2).map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={pageLinkClass(pathname === link.href)}
                  >
                    {link.label}
                  </Link>
                ))}
                <div ref={resourcesRef} className="group relative">
                  <button
                    type="button"
                    aria-expanded={resourcesOpen}
                    aria-haspopup="menu"
                    onClick={() => setResourcesOpen((open) => !open)}
                    className={`${pageLinkClass(
                      resourceActive(pathname) || resourcesOpen,
                    )} inline-flex cursor-pointer items-center gap-1 group-hover:bg-stone-100 group-hover:text-stone-900`}
                  >
                    Resources
                    <ChevronDown
                      className={`size-3.5 transition group-hover:rotate-180 ${resourcesOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    className={`absolute top-full left-0 z-[60] pt-2 ${
                      resourcesOpen ? "block" : "hidden group-hover:block"
                    }`}
                  >
                    <div
                      role="menu"
                      className="min-w-[17.5rem] rounded-xl border border-stone-200 bg-white p-2 shadow-lg"
                    >
                      {RESOURCE_LINKS.map((link) => {
                        const active = pathname === link.href;
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            role="menuitem"
                            className={`block whitespace-nowrap rounded-lg px-3 py-3.5 text-sm font-semibold transition ${
                              active
                                ? "bg-stone-100 text-teal-950"
                                : "text-stone-700 hover:bg-stone-50 hover:text-teal-900"
                            }`}
                          >
                            {link.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <Link
                  href="/contact"
                  className={pageLinkClass(pathname === "/contact")}
                >
                  Contact
                </Link>
              </nav>
            )}
          </div>

          {listingFlow ? (
            <Link
              href="/"
              aria-label={
                pathname === "/list-a-room/new"
                  ? "Close listing form"
                  : "Close draft preview"
              }
              className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-stone-800 transition hover:bg-stone-100"
            >
              <X className="size-5" strokeWidth={2.25} />
            </Link>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/rooms"
                className="rounded-full border border-stone-900 bg-white px-4 py-2 text-xs font-semibold text-stone-900 transition-all hover:bg-stone-100 active:scale-95 sm:px-5 sm:py-2.5 sm:text-sm"
              >
                <span className="sm:hidden">Find</span>
                <span className="hidden sm:inline">Find a Room</span>
              </Link>
              <Link
                href="/list-a-room"
                className="rounded-full border border-stone-900 bg-stone-900 px-4 py-2 text-xs font-semibold text-stone-50 shadow-sm transition-all hover:bg-stone-800 active:scale-95 sm:px-5 sm:py-2.5 sm:text-sm"
              >
                <span className="sm:hidden">List</span>
                <span className="hidden sm:inline">List a Room</span>
              </Link>
              <button
                type="button"
                className="inline-flex size-9 cursor-pointer items-center justify-center sm:hidden"
                aria-label={menuOpen ? "Close menu" : "Open menu"}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
              >
                <div className="space-y-1.5">
                  <motion.span
                    animate={menuOpen ? { rotate: 45, y: 6 } : { rotate: 0, y: 0 }}
                    className="block h-0.5 w-6 bg-stone-900 transition-all duration-300"
                  />
                  <motion.span
                    animate={menuOpen ? { opacity: 0 } : { opacity: 1 }}
                    className="block h-0.5 w-6 bg-stone-900 transition-all duration-300"
                  />
                  <motion.span
                    animate={menuOpen ? { rotate: -45, y: -6 } : { rotate: 0, y: 0 }}
                    className="block h-0.5 w-6 bg-stone-900 transition-all duration-300"
                  />
                </div>
              </button>
            </div>
          )}
        </div>
      </motion.header>

      <AnimatePresence>
        {!listingFlow && menuOpen ? (
          <>
            <motion.div
              key="mobile-menu-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMenuOpen(false)}
              className="fixed top-16 right-0 bottom-0 left-0 z-[60] bg-stone-900/40 sm:hidden"
            />
            <motion.div
              key="mobile-menu-drawer"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed top-16 right-0 bottom-0 z-[70] w-[min(20rem,85vw)] border-l border-stone-200/80 bg-stone-50 shadow-xl sm:hidden"
            >
              <nav aria-label="Mobile" className="flex h-full flex-col pt-4">
                <ul>
                  {MENU_LINKS.map((link) => {
                    const active = pathname === link.href;
                    return (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setMenuOpen(false)}
                          className={`block border-b border-stone-200 px-6 py-4 text-base font-semibold transition ${
                            active
                              ? "bg-stone-200/70 text-stone-900"
                              : "text-stone-800 hover:bg-stone-100 hover:text-teal-900"
                          }`}
                        >
                          {link.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <p className="px-6 pt-5 pb-1 text-xs font-bold uppercase tracking-wider text-stone-400">
                  Resources
                </p>
                <ul>
                  {RESOURCE_LINKS.map((link) => {
                    const active = pathname === link.href;
                    return (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setMenuOpen(false)}
                          className={`block border-b border-stone-200 px-6 py-3.5 text-[0.95rem] font-semibold leading-snug transition ${
                            active
                              ? "bg-stone-200/70 text-stone-900"
                              : "text-stone-800 hover:bg-stone-100 hover:text-teal-900"
                          }`}
                        >
                          {link.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </>
  );
}
