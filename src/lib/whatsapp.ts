import { storeConfig } from "@/config/store";

export function whatsappUrl(message: string, phone = process.env.NEXT_PUBLIC_WHATSAPP_PRIMARY) {
  const number = (phone || storeConfig.phones[0]).replace(/\D/g, "");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
