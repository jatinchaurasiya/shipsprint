import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/plus-jakarta-sans/800.css";
import { notFound, redirect } from "next/navigation";
import {
  createClient,
  extractPlan,
  getProfileWithPlan,
  getServerUser,
} from "@/lib/supabase/server";
import { EditorView } from "@/components/editor/editor-view";
import type { Site } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, getServerUser()]);

  if (!user) {
    // Encode the id: route params are URL-decoded, so a crafted path could
    // otherwise put control characters into the login redirect's ?next=.
    redirect(`/login?next=${encodeURIComponent(`/dashboard/editor/${id}`)}`);
  }

  const supabase = await createClient();

  // Run site lookup and cached profile+plan lookup concurrently.
  const [{ data: site, error }, profile] = await Promise.all([
    supabase
      .from("sites")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
    getProfileWithPlan(user.id),
  ]);

  if (error || !site) {
    notFound();
  }

  const plan = extractPlan(profile);

  return <EditorView site={site as Site} plan={plan} />;
}
