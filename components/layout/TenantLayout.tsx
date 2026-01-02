"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  Home,
  Receipt,
  CreditCard,
  ChevronLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Building } from "@/types/database";

interface TenantLayoutProps {
  children: ReactNode;
  buildingId: string;
  building?: Building | null;
}

export default function TenantLayout({
  children,
  buildingId,
  building,
}: TenantLayoutProps) {
  const pathname = usePathname();

  const navItems = [
    {
      label: "대시보드",
      href: `/tenant/${buildingId}/dashboard`,
      icon: LayoutDashboard,
    },
    {
      label: "내 세대",
      href: `/tenant/${buildingId}/unit`,
      icon: Home,
    },
    {
      label: "청구서",
      href: `/tenant/${buildingId}/bills`,
      icon: Receipt,
    },
    {
      label: "납부 현황",
      href: `/tenant/${buildingId}/payments`,
      icon: CreditCard,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/buildings"
              className="p-2 -ml-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-slate-600" />
            </Link>
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-900 truncate">
                {building?.name || "건물"}
              </p>
              <p className="text-xs text-slate-500">입주자 모드</p>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex gap-1 overflow-x-auto py-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors",
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main>{children}</main>
    </div>
  );
}
