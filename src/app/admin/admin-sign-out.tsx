"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function AdminSignOut() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setLoading(false);
      return;
    }

    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleSignOut}
      className="flex items-center gap-2 border border-white/20 px-4 py-3 text-xs text-white transition-colors hover:bg-white/10 disabled:opacity-50"
    >
      <LogOut size={15} />
      {loading ? "SIGNING OUT..." : "SIGN OUT"}
    </button>
  );
}