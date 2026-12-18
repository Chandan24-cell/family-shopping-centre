"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Archive,
  RotateCcw,
} from "lucide-react";

type Props = {
  productId: string;
  status: "draft" | "active" | "archived";
};

export function ProductStatusButton({ productId, status }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function updateStatus(nextStatus: "draft" | "active" | "archived") {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update product.");
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  function archiveProduct() {
    const confirmed = window.confirm(
      "Archive this product? It will disappear from the public store but remain in your database."
    );

    if (confirmed) {
      void updateStatus("archived");
    }
  }

  return (
    <div className="flex min-w-32 flex-col gap-2">
      {status === "active" ? (
        <button
          type="button"
          disabled={loading}
          onClick={() => void updateStatus("draft")}
          className="flex items-center gap-2 border border-[#ddd] px-3 py-2 text-[9px] tracking-widest hover:border-black disabled:opacity-50"
        >
          <EyeOff size={13} />
          {loading ? "UPDATING..." : "UNPUBLISH"}
        </button>
      ) : (
        <button
          type="button"
          disabled={loading}
          onClick={() => void updateStatus("active")}
          className="flex items-center gap-2 bg-black px-3 py-2 text-[9px] tracking-widest text-white hover:bg-[#333] disabled:opacity-50"
        >
          {status === "archived" ? <RotateCcw size={13} /> : <Eye size={13} />}
          {loading
            ? "UPDATING..."
            : status === "archived"
              ? "RESTORE"
              : "PUBLISH"}
        </button>
      )}

      {status !== "archived" && (
        <button
          type="button"
          disabled={loading}
          onClick={archiveProduct}
          className="flex items-center gap-2 px-3 py-2 text-[9px] tracking-widest text-[#999] hover:text-red-700 disabled:opacity-50"
        >
          <Archive size={13} />
          ARCHIVE
        </button>
      )}

      {error && (
        <p role="alert" className="max-w-40 text-[10px] text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
