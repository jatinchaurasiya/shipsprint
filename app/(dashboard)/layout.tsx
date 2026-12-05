import { redirect } from "next/navigation";
import {
  extractPlan,
  getProfileWithPlan,
  getServerUser,
} from "@/lib/supabase/server";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getProfileWithPlan(user.id);
  const plan = profile ? extractPlan(profile) : null;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 flex flex-col">
      <DashboardNav userEmail={user.email || ""} plan={plan} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
