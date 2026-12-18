import { redirect } from "next/navigation";

import { getAdminContext } from "@/lib/supabase/admin-auth";
import { AdminLoginForm } from "@/components/admin/admin-login-form";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const admin = await getAdminContext();

  if (admin) {
    redirect("/admin");
  }

  return (
    <main className="flex min-h-[75vh] items-center justify-center bg-[#f2f1ed] px-4 py-16">
      <AdminLoginForm />
    </main>
  );
}
