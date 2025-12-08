import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { countDownloadsForUserThisMonth } from "@/lib/db/usage";

export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session || !(session as any).dbUser?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = (session as any).dbUser.id as string;
  const downloadsThisMonth = await countDownloadsForUserThisMonth(userId);

  return NextResponse.json({
    downloadsThisMonth,
    freeLimit: 5,
  });
}
