import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session || !(session as any).dbUser?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session as any).dbUser.id as string;

  const { data: userData, error: userError } = await supabaseAdmin
    .from("users")
    .select("plan, unlimited_active, pro_lifetime")
    .eq("id", userId)
    .maybeSingle();

  if (userError) {
    console.error("[billing-status] Failed to fetch user", userError);
    return NextResponse.json(
      { error: "InternalError", message: "Failed to load billing status." },
      { status: 500 }
    );
  }

  const isUnlimited =
    (userData?.plan === "unlimited" ||
      userData?.plan === "pro" ||
      userData?.unlimited_active ||
      userData?.pro_lifetime) ??
    false;

  const { data: unlockRows, error: unlockError } = await supabaseAdmin
    .from("resume_unlocks")
    .select("resume_hash")
    .eq("user_id", userId)
    .eq("unlocked", true);

  if (unlockError) {
    console.error("[billing-status] Failed to fetch resume unlocks", unlockError);
    return NextResponse.json(
      { error: "InternalError", message: "Failed to load billing status." },
      { status: 500 }
    );
  }

  const unlockedResumeHashes =
    unlockRows?.map((row) => row.resume_hash).filter((hash): hash is string => Boolean(hash)) ??
    [];

  return NextResponse.json({
    isUnlimited,
    unlockedResumeHashes,
  });
}
