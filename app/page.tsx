import Link from "next/link";
import { Building2, ArrowRight } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-light/10 to-primary/5">
      <div className="max-w-lg mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-primary-dark mb-6">
            <Building2 className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-3">SelfBill</h1>
          <p className="text-lg text-slate-600">
            소규모 공동주택 관리비 플랫폼
          </p>
        </div>

        {/* Description */}
        <div className="bg-white rounded-2xl p-6 shadow-sm mb-8">
          <h2 className="font-semibold text-slate-900 mb-3">
            간편한 관리비 관리
          </h2>
          <ul className="space-y-2 text-slate-600">
            <li className="flex items-start gap-2">
              <span className="text-primary">✓</span>
              세대별 관리비 자동 계산
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">✓</span>
              SMS로 청구서 자동 발송
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">✓</span>
              납부 현황 실시간 관리
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">✓</span>
              입주자 앱에서 청구서 확인
            </li>
          </ul>
        </div>

        {/* CTA Buttons */}
        <div className="space-y-3">
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 w-full py-4 px-6 bg-primary hover:bg-primary-dark text-white font-semibold rounded-2xl transition-colors"
          >
            시작하기
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            href="/signup"
            className="flex items-center justify-center w-full py-4 px-6 bg-white hover:bg-slate-50 text-slate-900 font-semibold rounded-2xl border transition-colors"
          >
            회원가입
          </Link>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-slate-500 mt-8">
          로그인하면 서비스 이용약관 및 개인정보처리방침에 동의하게 됩니다.
        </p>
      </div>
    </div>
  );
}
