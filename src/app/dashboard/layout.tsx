import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrandMark } from "@/components/brand";
import { FallbackWarning } from "@/components/fallback-warning";
import { BottomNav, SidebarNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";

export const metadata: Metadata = {
  title: { default: "Dashboard · RacunLink", template: "%s · RacunLink" },
};

function Logo() {
  return (
    <Link href="/dashboard" aria-label="RacunLink, ke dashboard">
      <BrandMark size="sm" />
    </Link>
  );
}

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="flex min-h-full flex-1">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-card px-4 py-6 md:flex">
        <div className="mb-8 px-3">
          <Logo />
        </div>
        <div className="flex-1">
          <SidebarNav />
        </div>
        <LogoutButton />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header HP */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur md:hidden">
          <Logo />
          <LogoutButton compact />
        </header>

        <main className="flex-1 px-4 pt-6 pb-24 md:px-8 md:pt-8 md:pb-10">
          <Suspense>
            <FallbackWarning />
          </Suspense>
          {children}
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
