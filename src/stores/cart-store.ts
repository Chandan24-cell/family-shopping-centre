import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartLine = {
  productId: string;
  variantId?: string;
  quantity: number;
};

type CartState = {
  items: CartLine[];
  add: (productId: string, variantId?: string) => void;
  remove: (identifier: string) => void;
  setQuantity: (identifier: string, quantity: number) => void;
  clear: () => void;
};

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],

      add: (productId, variantId) =>
        set((state) => {
          const existing = state.items.find((item) =>
            variantId
              ? item.variantId === variantId
              : item.productId === productId && !item.variantId
          );

          if (existing) {
            return {
              items: state.items.map((item) =>
                item === existing
                  ? { ...item, quantity: item.quantity + 1 }
                  : item
              ),
            };
          }

          return {
            items: [
              ...state.items,
              {
                productId,
                ...(variantId ? { variantId } : {}),
                quantity: 1,
              },
            ],
          };
        }),

      remove: (identifier) =>
        set((state) => ({
          items: state.items.filter((item) =>
            item.variantId
              ? item.variantId !== identifier
              : item.productId !== identifier
          ),
        })),

      setQuantity: (identifier, quantity) =>
        set((state) => ({
          items:
            quantity < 1
              ? state.items.filter((item) =>
                  item.variantId
                    ? item.variantId !== identifier
                    : item.productId !== identifier
                )
              : state.items.map((item) => {
                  const matches = item.variantId
                    ? item.variantId === identifier
                    : item.productId === identifier;

                  return matches ? { ...item, quantity } : item;
                }),
        })),

      clear: () => set({ items: [] }),
    }),
    {
      name: "family-shopping-cart",
    }
  )
);
