import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import RepLayout from "@/components/layout/RepLayout";

interface RepLayoutPageProps {
  children: React.ReactNode;
  params: Promise<{ buildingId: string }>;
}

export default async function RepLayoutPage({
  children,
  params,
}: RepLayoutPageProps) {
  const { buildingId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 건물 조회
  const { data: building } = await supabase
    .from("buildings")
    .select("*")
    .eq("id", buildingId)
    .single();

  if (!building) {
    notFound();
  }

  // 멤버십 확인
  const { data: membership } = await supabase
    .from("building_members")
    .select("*")
    .eq("building_id", buildingId)
    .eq("user_id", user.id)
    .eq("role", "rep")
    .single();

  if (!membership) {
    redirect("/my-buildings");
  }

  return (
    <RepLayout buildingId={buildingId} building={building}>
      {children}
    </RepLayout>
  );
}
