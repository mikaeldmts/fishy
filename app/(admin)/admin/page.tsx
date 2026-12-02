import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { adminExists } from "@/lib/admin";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { AdminBootstrap } from "@/components/admin/AdminBootstrap";

export const dynamic = "force-dynamic";
export const metadata = { title: "Painel administrativo" };

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");

  const isAdmin = user.role === "ADMIN" && !user.isBanned;

  if (!isAdmin) {
    const hasAdmin = await adminExists();
    // Usuário comum NUNCA vê o admin: volta para o lago.
    if (hasAdmin) redirect("/lake");
    // Sem nenhum ADMIN no banco: tela de bootstrap do primeiro admin.
    return <AdminBootstrap nick={user.nick} clerkId={user.clerkId} />;
  }

  return <AdminDashboard adminNick={user.nick} />;
}
