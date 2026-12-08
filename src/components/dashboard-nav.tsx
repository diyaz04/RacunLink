"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { BarChart3, MessageSquareText, Package, Settings } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/dashboard/produk", label: "Produk", icon: Package },
  { href: "/dashboard/statistik", label: "Statistik", icon: BarChart3 },
  { href: "/dashboard/caption", label: "Caption", icon: MessageSquareText },
  { href: "/dashboard/pengaturan", label: "Pengaturan", icon: Settings },
] as const;

type IsActive = (href: string) => boolean;
const NONE_ACTIVE: IsActive = () => false;

/**
 * usePathname() di route dinamis harus di dalam <Suspense>.
 * Fallback: menu yang sama tanpa penanda aktif (tampil di static shell).
 */
function WithActive({ render }: { render: (isActive: IsActive) => React.ReactNode }) {
  return <Suspense fallback={render(NONE_ACTIVE)}><ActiveResolver render={render} /></Suspense>;
}

function ActiveResolver({ render }: { render: (isActive: IsActive) => React.ReactNode }) {
  const pathname = usePathname();
  return render((href) => pathname === href || pathname.startsWith(`${href}/`));
}

function SidebarItems({ isActive }: { isActive: IsActive }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              active ? "bg-accent/10 text-accent" : "text-muted hover:bg-white/5 hover:text-foreground"
            }`}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function BottomItems({ isActive }: { isActive: IsActive }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-4">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition ${
                  active ? "text-accent" : "text-muted"
                }`}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Sidebar untuk layar lebar (md ke atas). */
export function SidebarNav() {
  return <WithActive render={(isActive) => <SidebarItems isActive={isActive} />} />;
}

/** Bottom navigation untuk HP. */
export function BottomNav() {
  return <WithActive render={(isActive) => <BottomItems isActive={isActive} />} />;
}
