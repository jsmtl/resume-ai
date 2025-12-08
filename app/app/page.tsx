import { redirect } from "next/navigation";
import AppPageClient from "./AppPageClient";
import { auth } from "@/lib/auth";

export default async function ResumeAppPage() {
  const session = await auth();

  if (!session?.user?.email) {
    redirect("/signin");
  }

  return <AppPageClient userEmail={session.user.email} />;
}
