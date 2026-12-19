import { AdminMobileNav, AdminNav } from "@/components/admin/admin-nav";
import { requireRole } from "@/lib/auth/guards";

export const instant = false;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["ADMIN"], "/admin");

  return (
    <div className="mx-auto flex w-full max-w-6xl">
      <aside className="hidden w-56 shrink-0 border-r md:block">
        <AdminNav />
      </aside>
      <div className="min-w-0 flex-1">
        <div className="border-b px-4 py-3 md:hidden">
          <AdminMobileNav />
        </div>
        {children}
      </div>
    </div>
  );
}
