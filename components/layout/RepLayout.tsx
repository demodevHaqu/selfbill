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
  Settings,
  ChevronLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Building } from "@/types/database";

interface RepLayoutProps {
  children: ReactNode;
  buildingId: string;
  building?: Building | null;
}

export default function RepLayout({
  children,
  buildingId,
  building,
}: RepLayoutProps) {
  const pathname = usePathname();

  const navItems = [
    {
      label: "대시보드",
      href: `/rep/${buildingId}/dashboard`,
      icon: LayoutDashboard,
    },
    {
      label: "세대 관리",
      href: `/rep/${buildingId}/units`,
      icon: Home,
    },
    {
      label: "관리비",
      href: `/rep/${buildingId}/billing`,
      icon: Receipt,
    },
    {
      label: "납부 현황",
      href: `/rep/${buildingId}/payments`,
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
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-900 truncate">
                {building?.name || "건물"}
              </p>
              <p className="text-xs text-slate-500">대표자 모드</p>
            </div>
            <Link
              href={`/rep/${buildingId}/settings`}
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Settings className="w-5 h-5 text-slate-600" />
            </Link>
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
                      ? "bg-primary text-white"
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
