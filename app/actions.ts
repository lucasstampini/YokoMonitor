"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase";

export async function addSite(formData: FormData): Promise<{ error?: string }> {
  const name = String(formData.get("name") ?? "").trim();
  const rawUrl = String(formData.get("url") ?? "").trim();

  if (!name) return { error: "Nome é obrigatório" };
  if (!rawUrl) return { error: "URL é obrigatória" };

  let url: string;
  try {
    const withProtocol = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const parsed = new URL(withProtocol);
    if (!parsed.hostname.includes(".")) throw new Error();
    url = parsed.toString().replace(/\/$/, "");
  } catch {
    return { error: "URL inválida" };
  }

  const supabase = createAdminClient();
  const { error } = await supabase.from("sites").insert({ name, url });
  if (error) {
    return {
      error: error.code === "23505" ? "Esse site já está cadastrado" : error.message,
    };
  }

  revalidatePath("/");
  return {};
}

export async function deleteSite(id: string) {
  const supabase = createAdminClient();
  await supabase.from("sites").delete().eq("id", id);
  revalidatePath("/");
}

export async function toggleSite(id: string, active: boolean) {
  const supabase = createAdminClient();
  // Site pausado volta como 'unknown' para não disparar email de recuperação
  await supabase
    .from("sites")
    .update(active ? { active, status: "unknown", consecutive_fails: 0 } : { active })
    .eq("id", id);
  revalidatePath("/");
}
