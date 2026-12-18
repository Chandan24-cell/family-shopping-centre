import { z } from "zod";

export const orderSchema = z.object({
  customer: z.object({ name: z.string().trim().min(2).max(100), phone: z.string().trim().min(7).max(20), address: z.string().trim().min(5).max(300) }),
  items: z.array(z.object({ productId: z.string().min(1), quantity: z.number().int().min(1).max(50) })).min(1).max(50),
});
