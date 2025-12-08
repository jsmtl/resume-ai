import { supabaseAdmin } from "@/lib/supabase";

export type DBUser = {
  id: string;
  email: string;
  plan: "free" | "unlimited" | "pro";
  unlimited_active: boolean;
  unlimited_expires_at: string | null;
  pro_lifetime: boolean;
};

export async function getOrCreateUserByEmail(email: string): Promise<DBUser> {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select(
      "id, email, plan, unlimited_active, unlimited_expires_at, pro_lifetime"
    )
    .eq("email", email)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    throw new Error(`Failed to fetch user: ${error.message}`);
  }

  if (data) {
    return data as DBUser;
  }

  const { data: insertData, error: insertError } = await supabaseAdmin
    .from("users")
    .insert({
      email,
      plan: "free",
      unlimited_active: false,
      unlimited_expires_at: null,
      pro_lifetime: false,
    })
    .select(
      "id, email, plan, unlimited_active, unlimited_expires_at, pro_lifetime"
    )
    .single();

  if (insertError || !insertData) {
    throw new Error(
      `Failed to create user: ${
        insertError ? insertError.message : "Unknown error"
      }`
    );
  }

  return insertData as DBUser;
}

export async function updateUserLastLogin(userId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("users")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", userId);

  if (error) {
    throw new Error(`Failed to update last login: ${error.message}`);
  }
}
