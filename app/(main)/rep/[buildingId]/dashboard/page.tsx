import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import {
  Home,
  Receipt,
  CreditCard,
  Settings,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { formatCurrency, formatYearMonth } from "@/lib/utils";

interface RepDashboardPageProps {
  params: Promise<{ buildingId: string }>;
}

export default async function RepDashboardPage({
  params,
}: RepDashboardPageProps) {
  const { buildingId } = await params;
  const supabase = await createClient();

  // 건물 정보
  const { data: building } = await supabase
    .from("buildings")
    .select("*")
    .eq("id", buildingId)
    .single();

  // 세대 수
  const { count: unitCount } = await supabase
    .from("units")
    .select("*", { count: "exact", head: true })
    .eq("building_id", buildingId)
    .eq("status", "active");

  // 현재 월 청구 사이클
  const now = new Date();
  const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const { data: currentCycle } = await supabase
    .from("bill_cycles")
    .select("*")
    .eq("building_id", buildingId)
    .eq("year_month", currentYearMonth)
    .single();

  // 납부 현황
  const { data: paymentStatuses } = await supabase
    .from("payment_statuses")
    .select("*")
    .eq("building_id", buildingId)
    .eq("year_month", currentYearMonth);

  const paidCount = paymentStatuses?.filter((p) => p.status === "paid").length || 0;
  const unpaidCount = paymentStatuses?.filter((p) => p.status === "unpaid").length || 0;

  const quickActions = [
    {
      label: "세대 관리",
      href: `/rep/${buildingId}/units`,
      icon: Home,
      color: "blue",
      description: `${unitCount || 0}세대 등록됨`,
    },
    {
      label: "관리비 입력",
      href: `/rep/${buildingId}/billing`,
      icon: Receipt,
      color: "purple",
      description: currentCycle ? "이번 달 입력 완료" : "이번 달 미입력",
    },
    {
      label: "납부 현황",
      href: `/rep/${buildingId}/payments`,
      icon: CreditCard,
      color: "green",
      description: `완납 ${paidCount} / 미납 ${unpaidCount}`,
    },
    {
      label: "설정",
      href: `/rep/${buildingId}/settings`,
      icon: Settings,
      color: "slate",
      description: "건물 및 관리비 설정",
    },
  ];

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* 이번 달 요약 */}
      <div className="bg-gradient-to-br from-primary-light/20 to-primary/10 rounded-2xl p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-semibold text-primary">
            {formatYearMonth(currentYearMonth)}
          </span>
          {currentCycle?.status === "sent" ? (
            <span className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
              <CheckCircle2 className="w-3 h-3" />
              발송완료
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full">
              <AlertCircle className="w-3 h-3" />
              미발송
            </span>
          )}
        </div>
        <p className="text-3xl font-bold text-slate-900">
          {formatCurrency(currentCycle?.total_amount || 0)}
        </p>
        <p className="text-sm text-slate-600 mt-1">
          {unitCount || 0}세대 · 납기일 매월 {building?.billing_due_day || 10}일
        </p>
      </div>

      {/* Quick Actions */}
      <div className="space-y-3">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className="flex items-center gap-4 p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all group"
            >
              <div
                className={`w-12 h-12 rounded-xl bg-${action.color}-100 flex items-center justify-center`}
              >
                <Icon className={`w-6 h-6 text-${action.color}-600`} />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-900">{action.label}</p>
                <p className="text-sm text-slate-500">{action.description}</p>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-primary transition-colors" />
            </Link>
          );
        })}
      </div>

      {/* Bank Account Info */}
      {building?.bank_name && (
        <div className="mt-6 p-4 bg-white rounded-2xl shadow-sm">
          <p className="text-sm font-medium text-slate-500 mb-2">입금 계좌</p>
          <p className="font-semibold text-slate-900">
            {building.bank_name} {building.bank_account}
          </p>
          <p className="text-sm text-slate-500">예금주: {building.bank_holder}</p>
        </div>
      )}
    </div>
  );
}
