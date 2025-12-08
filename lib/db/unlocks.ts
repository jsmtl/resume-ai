import { supabaseAdmin } from "@/lib/supabase";

export async function isResumeUnlocked(
  userId: string,
  resumeHash: string
): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("resume_unlocks")
    .select("id")
    .eq("user_id", userId)
    .eq("resume_hash", resumeHash)
    .eq("unlocked", true)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    throw new Error(`Failed to check unlock: ${error.message}`);
  }

  return Boolean(data);
}

export async function unlockResume(
  userId: string,
  resumeHash: string
): Promise<void> {
  const { error } = await supabaseAdmin.from("resume_unlocks").upsert(
    {
      user_id: userId,
      resume_hash: resumeHash,
      unlocked: true,
    },
    { onConflict: "user_id,resume_hash" }
  );

  if (error) {
    throw new Error(`Failed to unlock resume: ${error.message}`);
  }
}
