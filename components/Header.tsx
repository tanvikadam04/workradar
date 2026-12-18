"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { rememberScreen, useCameFrom } from "@/lib/cameFrom";
import { actions, PEOPLE, useStore } from "@/lib/store";
import { countNewToSort } from "@/lib/rules";

type MenuItem = { href: string; label: string; badge?: number };

export default function Header() {
  const state = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const cameFrom = useCameFrom();

  useEffect(() => {
    rememberScreen(pathname);
  }, [pathname]);

  const isManager = state.viewer === "Neha";
  const person = PEOPLE.find((p) => p.name === state.viewer);
  const newCount = countNewToSort(state.newTasks);

  const items: MenuItem[] = isManager
    ? [
        { href: "/", label: "Today" },
        { href: "/new", label: "New", badge: newCount },
        { href: "/feed", label: "Priority feed" },
        { href: "/plan", label: "Plan" },
        { href: "/close", label: "Close the day" },
        { href: "/progress", label: "Progress" },
      ]
    : [
        { href: "/my-tasks", label: "My tasks" },
        { href: "/my-tasks#team-plan", label: "Team plan" },
      ];

  // Task details highlights the screen it was opened from (the priority feed if there was none).
  const shownPath = pathname.startsWith("/task/")
    ? (cameFrom ?? (isManager ? "/feed" : "/my-tasks"))
    : pathname;
  const onSearch = shownPath.startsWith("/search");

  function isActive(href: string) {
    if (href.includes("#")) return false;
    // The full summary is opened from Today, so Today stays highlighted.
    if (href === "/" && shownPath.startsWith("/summary")) return true;
    return href === "/" ? shownPath === "/" : shownPath.startsWith(href);
  }

  // On a phone the menu scrolls inside itself. Move it so the current screen's item is in view.
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current) return;
    const left = current.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
    const right = left + current.offsetWidth;
    if (left < nav.scrollLeft) nav.scrollLeft = left;
    else if (right > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = right - nav.clientWidth;
  }, [shownPath, state.viewer]);

  function handleSwitch() {
    const goingTo = isManager ? "/my-tasks" : "/";
    actions.switchViewer();
    router.push(goingTo);
  }

  return (
    <header className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-3 px-5 pt-5 pb-4 md:px-14">
      <Link
        href={isManager ? "/" : "/my-tasks"}
        className="flex min-h-11 items-center font-heading text-2xl text-ink"
      >
        WorkRadar
      </Link>

      {/* On a phone the menu takes its own row and scrolls inside itself. */}
      <nav
        ref={navRef}
        aria-label="Main menu"
        className="order-last -mx-1 w-full overflow-x-auto lg:order-none lg:mx-0 lg:w-auto lg:flex-1"
      >
        <ul className="flex items-center gap-1 px-1 py-1">
          {items.map((item) => {
            const active = isActive(item.href);
            return (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap ${
                    active ? "bg-brand text-white" : "text-ink hover:bg-white"
                  }`}
                >
                  {item.label}
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-immediate px-1.5 text-xs font-bold text-white">
                      {item.badge}
                      <span className="sr-only"> to sort</span>
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="ml-auto flex items-center gap-3">
        {isManager && (
          <Link
            href="/search"
            aria-label="Search"
            aria-current={onSearch ? "page" : undefined}
            className={`flex h-11 w-11 items-center justify-center rounded-full ${
              onSearch ? "bg-brand text-white" : "text-ink hover:bg-white"
            }`}
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </Link>
        )}

        <div className="flex items-center gap-2 rounded-full border border-line bg-card py-1 pr-2 pl-1">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-full font-bold text-ink"
            style={{ backgroundColor: person?.color }}
          >
            {state.viewer[0]}
          </span>
          <span className="text-sm font-semibold whitespace-nowrap">
            {state.viewer}, {isManager ? "manager" : "member"}
          </span>
          <button
            type="button"
            onClick={handleSwitch}
            aria-label={isManager ? "Switch to Ravi, member" : "Switch to Neha, manager"}
            className="min-h-11 rounded-full px-2 text-sm underline underline-offset-2 hover:text-brand"
          >
            Switch
          </button>
        </div>
      </div>
    </header>
  );
}
