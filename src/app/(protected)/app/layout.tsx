import { KampusKuShell } from "@/components/kampusku/app-shell";
import { hasPermission, requireSession } from "@/lib/session";

export const runtime = "nodejs";

export default async function KampusKuAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireSession();
  const isAdmin = await hasPermission(user.id, { notes: ["read-any"] });

  return (
    <KampusKuShell
      userName={user.name}
      userEmail={user.email}
      isAdmin={isAdmin}
    >
      {children}
    </KampusKuShell>
  );
}
