import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Files,
  FolderOpen,
  LayoutDashboard,
  Library,
  ListTree,
  Shapes,
  Users,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

export const workspaceNav: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Question Bank", href: "/questions", icon: Library },
  { label: "Past Papers", href: "/papers", icon: FolderOpen },
  { label: "Generated Papers", href: "/generated-papers", icon: Files },
];

export const adminNav: NavItem[] = [
  { label: "Subjects", href: "/subjects", icon: BookOpen, adminOnly: true },
  { label: "Topics", href: "/topics", icon: ListTree, adminOnly: true },
  { label: "Question Types", href: "/question-types", icon: Shapes, adminOnly: true },
  { label: "Users", href: "/users", icon: Users, adminOnly: true },
];

export const allNav = [...workspaceNav, ...adminNav];

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
