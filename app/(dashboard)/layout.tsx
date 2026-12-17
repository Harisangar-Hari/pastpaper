import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user?.id) redirect("/login");

  return (
    <DashboardShell
      user={{
        id: user.id,
        name: user.name ?? "Teacher",
        email: user.email ?? "",
        role: user.role,
      }}
    >
      {children}
    </DashboardShell>
  );
}
