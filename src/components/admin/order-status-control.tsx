
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type OrderStatus =
  | "pending"
  | "awaiting_payment"
  | "payment_verification"
  | "confirmed"
  | "preparing"
  | "ready_for_pickup"
  | "completed"
  | "cancelled";

const actions: Partial<
  Record<OrderStatus, { status: OrderStatus; label: string }[]>
> = {
  pending: [
    { status: "confirmed", label: "CONFIRM ORDER" },
    { status: "cancelled", label: "CANCEL ORDER" },
  ],
  confirmed: [
    { status: "preparing", label: "START PREPARING" },
    { status: "cancelled", label: "CANCEL ORDER" },
  ],
  preparing: [
    { status: "ready_for_pickup", label: "READY FOR PICKUP" },
    { status: "completed", label: "MARK COMPLETED" },
    { status: "cancelled", label: "CANCEL ORDER" },
  ],
  ready_for_pickup: [
    { status: "completed", label: "MARK COMPLETED" },
    { status: "cancelled", label: "CANCEL ORDER" },
  ],
};

export function OrderStatusControl({
  orderId,
  status,
}: {
  orderId: string;
  status: OrderStatus;
}) {
  const router = useRouter();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const availableActions = actions[status] ?? [];

  async function updateStatus(nextStatus: OrderStatus) {
    const confirmationMessage =
      nextStatus === "cancelled"
        ? "Cancel this order and release its reserved stock?"
        : nextStatus === "completed"
          ? "Mark this order as completed and deduct the reserved stock?"
          : `Change order status to ${nextStatus.replaceAll("_", " ")}?`;

    if (!window.confirm(confirmationMessage)) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        `/api/admin/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: nextStatus,
          }),
        }
      );

      const result = (await response.json()) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(
          result.error ?? "Unable to update order status."
        );
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update order status."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      {availableActions.length > 0 ? (
        <div className="flex flex-wrap gap-3">
          {availableActions.map((action) => {
            const isDanger = action.status === "cancelled";

            return (
              <button
                key={action.status}
                type="button"
                disabled={saving}
                onClick={() => updateStatus(action.status)}
                className={`px-5 py-3 text-[10px] tracking-widest transition-colors disabled:opacity-50 ${
                  isDanger
                    ? "border border-red-300 text-red-700 hover:bg-red-50"
                    : "bg-black text-white hover:bg-[#333]"
                }`}
              >
                {saving ? "PLEASE WAIT..." : action.label}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-[#777]">
          No further status changes are available for this order.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-4 border border-red-200 bg-red-50 p-3 text-xs text-red-800"
        >
          {error}
        </p>
      )}
    </div>
  );
}
