import { toast } from "@/patio-ui/react";

export const copyText = async (text: string, message = "Copiado") => {
  try {
    await navigator.clipboard.writeText(text);
    toast(message, { tone: "ok" });
  } catch {
    toast("No se pudo copiar", { tone: "danger" });
  }
};
