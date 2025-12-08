import { supabaseAdmin } from "@/lib/supabase";

export async function recordAiUsage(userId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("ai_usage_events")
    .insert({ user_id: userId });

  if (error) {
    throw new Error(`Failed to record AI usage: ${error.message}`);
  }
}

export async function countAiRunsForUserToday(userId: string): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const { count, error } = await supabaseAdmin
    .from("ai_usage_events")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", startOfDay.toISOString());

  if (error) {
    throw new Error(`Failed to count AI runs: ${error.message}`);
  }

  return count ?? 0;
}

export async function recordDownloadEvent(
  userId: string,
  resumeHash: string | null,
  format: "pdf" | "docx"
): Promise<void> {
  const { error } = await supabaseAdmin.from("download_events").insert({
    user_id: userId,
    resume_hash: resumeHash,
    format,
  });

  if (error) {
    throw new Error(`Failed to record download: ${error.message}`);
  }
}

export async function countDownloadsForUserThisMonth(
  userId: string
): Promise<number> {
  const now = new Date();
  const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

  const { count, error } = await supabaseAdmin
    .from("download_events")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", startOfMonth.toISOString());

  if (error) {
    throw new Error(`Failed to count downloads: ${error.message}`);
  }

  return count ?? 0;
}
