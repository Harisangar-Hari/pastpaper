"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  ChevronDown,
  GraduationCap,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { allNav, adminNav, isActivePath, workspaceNav, type NavItem } from "@/components/layout/nav-config";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/theme-toggle";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "TEACHER";
}

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-3 rounded-lg focus-visible:ring-offset-slate-950">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-950/40">
        <GraduationCap className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="leading-tight">
        <span className="block text-base font-bold tracking-tight text-white">PastPaper</span>
        <span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
          A/L Question Bank
        </span>
      </span>
    </Link>
  );
}

function NavLink({ item, pathname, onNavigate }: { item: NavItem; pathname: string; onNavigate?: () => void }) {
  const active = isActivePath(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-offset-slate-950",
        active ? "bg-white/10 text-white shadow-inner" : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
      )}
    >
      {active ? (
        <span className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-indigo-400" aria-hidden="true" />
      ) : null}
      <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-indigo-300" : "text-slate-500 group-hover:text-slate-300")} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function SidebarBody({
  user,
  pathname,
  onNavigate,
}: {
  user: ShellUser;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-slate-950 text-slate-100">
      <div className="flex h-16 items-center px-5">
        <Brand />
      </div>
      <nav aria-label="Main navigation" className="flex-1 space-y-6 overflow-y-auto px-3 py-4 thin-scroll">
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">Workspace</p>
          <div className="space-y-1">
            {workspaceNav.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
        {user.role === "ADMIN" ? (
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Administration
            </p>
            <div className="space-y-1">
              {adminNav.map((item) => (
                <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ) : null}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 text-xs font-bold text-white">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">
              {user.role === "ADMIN" ? <ShieldCheck className="h-3 w-3" /> : <UserRound className="h-3 w-3" />}
              {user.role}
            </p>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="rounded-md p-2 text-slate-400 transition hover:bg-white/10 hover:text-white focus-visible:ring-offset-slate-950"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function DashboardShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const current = allNav.find((item) => isActivePath(pathname, item.href));

  return (
    <div className="min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarBody user={user} pathname={pathname} />
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/70 sm:px-6 lg:px-8">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border bg-card text-foreground shadow-sm transition hover:bg-accent lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-[86vw] max-w-[280px] gap-0 border-slate-800 bg-slate-950 p-0 text-slate-100 [&>button]:text-slate-300 [&>button:hover]:bg-white/10 [&>button]:focus-visible:ring-offset-slate-950"
            >
              <SheetTitle className="sr-only">Navigation menu</SheetTitle>
              <SidebarBody user={user} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>

          <div className="min-w-0 flex-1">
            <p className="hidden text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:block">
              {current?.adminOnly ? "Administration" : "Workspace"}
            </p>
            <p className="truncate text-base font-semibold text-foreground">{current?.label ?? "PastPaper"}</p>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full border bg-card py-1 pl-1 pr-2 text-left shadow-sm transition hover:bg-accent sm:pr-3"
                  aria-label="Open account menu"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white">
                    {initials(user.name)}
                  </span>
                  <span className="hidden min-w-0 sm:block">
                    <span className="block max-w-[130px] truncate text-xs font-semibold leading-tight text-foreground">
                      {user.name}
                    </span>
                    <span className="block text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      {user.role}
                    </span>
                  </span>
                  <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="normal-case tracking-normal">
                  <span className="block text-sm font-semibold text-foreground">{user.name}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard">
                    <UserRound /> Dashboard
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={(event) => {
                    event.preventDefault();
                    void signOut({ callbackUrl: "/login" });
                  }}
                  className="text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950"
                >
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
