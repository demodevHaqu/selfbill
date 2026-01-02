import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Building2, Plus, ChevronRight, Users } from "lucide-react";

export default async function BuildingsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 사용자의 멤버십 조회
  const { data: memberships } = await supabase
    .from("building_members")
    .select(`
      *,
      buildings (*)
    `)
    .eq("user_id", user.id);

  const repBuildings =
    memberships?.filter((m) => m.role === "rep").map((m) => m.buildings) || [];
  const tenantBuildings =
    memberships?.filter((m) => m.role === "tenant").map((m) => m.buildings) ||
    [];

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-lg mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">내 건물</h1>
            <p className="text-slate-500 mt-1">관리 중인 건물을 선택하세요</p>
          </div>
          <Link
            href="/buildings/new"
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors"
          >
            <Plus className="w-4 h-4" />
            건물 등록
          </Link>
        </div>

        {/* Rep Buildings */}
        {repBuildings.length > 0 && (
          <section className="mb-8">
            <h2 className="text-sm font-semibold text-slate-500 mb-3 flex items-center gap-2">
              <Users className="w-4 h-4" />
              관리 중인 건물
            </h2>
            <div className="space-y-3">
              {repBuildings.map((building) => (
                <Link
                  key={building?.id}
                  href={`/rep/${building?.id}/dashboard`}
                  className="flex items-center gap-4 p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">
                      {building?.name}
                    </p>
                    <p className="text-sm text-slate-500">
                      {building?.address || "주소 미입력"}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-primary transition-colors" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Tenant Buildings */}
        {tenantBuildings.length > 0 && (
          <section className="mb-8">
            <h2 className="text-sm font-semibold text-slate-500 mb-3 flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              입주 중인 건물
            </h2>
            <div className="space-y-3">
              {tenantBuildings.map((building) => (
                <Link
                  key={building?.id}
                  href={`/tenant/${building?.id}/dashboard`}
                  className="flex items-center gap-4 p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all group"
                >
                  <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-slate-900">
                      {building?.name}
                    </p>
                    <p className="text-sm text-slate-500">
                      {building?.address || "주소 미입력"}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-600 transition-colors" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Empty State */}
        {repBuildings.length === 0 && tenantBuildings.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-8 h-8 text-slate-400" />
            </div>
            <p className="text-slate-500 mb-4">등록된 건물이 없습니다</p>
            <Link
              href="/buildings/new"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition-colors"
            >
              <Plus className="w-4 h-4" />
              첫 번째 건물 등록하기
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
