# SelfBill - 소규모 공동주택 관리비 플랫폼

## 프로젝트 개요

SelfBill은 소규모 공동주택(빌라, 다세대주택 등)의 관리비를 효율적으로 관리할 수 있는 웹 애플리케이션입니다. 건물 대표자(관리인)와 입주자 모두를 위한 기능을 제공합니다.

## 핵심 기능

### 대표자(관리인) 기능

| 기능 | 설명 |
|------|------|
| 건물 등록 | 건물 기본 정보, 은행 계좌, 관리비 설정 |
| 세대 관리 | 세대 추가/수정/삭제, 입주자 정보 관리 |
| 관리비 항목 설정 | 일반관리비, 수선유지비, 기타(세대별) 항목 템플릿 |
| 월별 관리비 입력 | 항목별 금액 입력, 세대별 변동금액 지원 |
| 세대별 청구 계산 | 균등 배분 또는 지분율 기반 자동 계산 |
| 청구서 발송 | SMS를 통한 청구서 알림 (Aligo 연동) |
| 납부 현황 관리 | 완납/부분납/미납 상태 관리 |

### 입주자 기능

| 기능 | 설명 |
|------|------|
| 대시보드 | 최신 청구서 확인, 납부 상태 조회 |
| 내 세대 정보 | 세대 정보 확인 및 추가 정보 입력 |
| 청구서 조회 | 월별 관리비 청구서 상세 내역 |
| 납부 현황 | 월별 납부 상태 확인 |

## 사용자 역할

- **대표자 (Rep)**: 건물 관리인, 모든 관리 기능 접근 가능
- **입주자 (Tenant)**: 본인 세대 정보 및 청구서 조회

## 데이터 모델

### 핵심 엔티티

```
Building (건물)
├── name: 건물명
├── address: 주소
├── unit_count: 세대 수
├── bank_name, bank_account, bank_holder: 입금 계좌 정보
├── billing_method: 부과 방식 (균등/지분율)
├── billing_period_start, billing_period_end: 부과 기간
├── billing_due_day: 납기일
└── late_fee_rate_percent: 연체율

BuildingMember (멤버십)
├── building_id: 건물 참조
├── user_id: 사용자 참조
├── role: 역할 (대표자/입주자)
└── unit_id: 연결된 세대 (입주자인 경우)

Unit (세대)
├── building_id: 건물 참조
├── dong, ho, floor: 동/호/층
├── unit_name: 세대명 표시
├── tenant_name, tenant_phone: 입주자 정보
├── share_ratio: 지분율 (%)
├── status: 상태 (active/inactive)
└── needs_review: 검토 필요 여부

BillItemTemplate (관리비 항목 템플릿)
├── building_id: 건물 참조
├── name: 항목명
├── category: 분류 (일반/수선/기타)
├── default_type: 공용/세대별
├── default_amount: 기본 금액
├── default_months: 적용 월
└── default_target_unit_ids: 대상 세대

BillCycle (청구 사이클)
├── building_id: 건물 참조
├── year_month: 청구 연월 (YYYY-MM)
├── year, month: 연도, 월
├── status: 상태 (draft/sent)
├── total_amount: 총 금액
└── is_locked: 잠금 여부

BillItem (청구 항목)
├── bill_cycle_id: 사이클 참조
├── template_id: 템플릿 참조
├── name, category, type: 항목 정보
├── amount_total: 총 금액
├── target_unit_ids: 대상 세대
└── unit_amounts: 세대별 금액 (JSON)

UnitCharge (세대별 청구)
├── bill_cycle_id: 사이클 참조
├── unit_id: 세대 참조
├── year_month: 청구 연월
├── amount_total: 청구 금액
├── breakdown_json: 항목별 내역
├── late_fee_amount: 연체료
├── after_due_amount: 납기후 금액
├── is_sent: 발송 여부
└── sent_at: 발송 일시

PaymentStatus (납부 상태)
├── unit_charge_id: 청구 참조
├── unit_id: 세대 참조
├── year_month: 연월
├── status: 상태 (미납/부분납/완납)
├── charged_amount: 청구 금액
├── paid_amount: 납부 금액
├── paid_at: 납부일
└── memo: 메모

NotificationLog (알림 로그)
├── building_id: 건물 참조
├── event_type: 이벤트 유형
├── to_phone: 수신 번호
├── title, body: 내용
├── status: 발송 상태
└── sent_at: 발송 일시
```

## 청구 프로세스 흐름

```
1. 관리비 항목 설정 (RepFeeItems)
   - 일반관리비: 관리비, 청소비, 경비비 등
   - 수선유지비: 수선충당금, 장기수선충당금
   - 기타: 세대별 개별 비용 (전기, 수도 등)

2. 관리비 설정 (RepBillingSettings)
   - 부과 방식: 균등 배분 / 지분율 부과
   - 부과 기간: 시작일 ~ 종료일
   - 납기일: 매월 N일
   - 연체율: N%

3. 월별 관리비 입력 (RepBillingMonthlyEdit)
   - 항목별 금액 입력
   - 세대별 항목은 개별 금액 입력

4. 세대별 청구 계산 (RepBillingUnitCharges)
   - 공용 항목: 균등 또는 지분율 배분
   - 세대별 항목: 해당 세대에만 부과
   - 연체료 자동 계산

5. 청구서 발송 (RepBillingSend)
   - SMS로 청구서 알림 발송
   - Aligo API 연동

6. 납부 현황 관리 (RepPaymentsManage)
   - 완납/부분납/미납 상태 관리
   - 납부 금액 및 일자 기록
```

## 기술 스택

### 현재 (Next.js 15) - 마이그레이션 완료
- Next.js 15 App Router
- Supabase (PostgreSQL + Auth)
- Tailwind CSS + shadcn/ui
- Aligo SMS API

### 이전 스택 (Base44 플랫폼) - 마이그레이션됨
- ~~React 18 + Vite~~
- ~~React Router~~
- ~~Base44 SDK (백엔드)~~

## 개발 현황

### 완료된 기능
- [x] 건물 등록 및 설정 마법사
- [x] 세대 관리 (CRUD)
- [x] 관리비 항목 템플릿 관리
- [x] 월별 관리비 입력
- [x] 세대별 청구 계산 (균등/지분율)
- [x] 청구서 SMS 발송 (Aligo)
- [x] 납부 현황 관리
- [x] 입주자 대시보드
- [x] 입주자 청구서/납부 조회
- [x] 입주자 세대 정보 수정

### 마이그레이션 완료 (2026-01-02)
- [x] Next.js 15 App Router 마이그레이션
- [x] Supabase 데이터베이스 연동
- [x] 사용자 인증 (Supabase Auth)
- [x] shadcn/ui 컴포넌트 복원 (48개)
- [x] 전체 페이지 마이그레이션 (28개 라우트)

> 상세 내용은 [MIGRATION_LOG.md](./MIGRATION_LOG.md) 참조

### 예정된 기능
- [ ] 관리비 자동 계산 (정기)
- [ ] 납부 알림 자동 발송
- [ ] 엑셀 내보내기
- [ ] 관리비 통계/리포트

## 환경 변수

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Aligo SMS
ALIGO_API_KEY=
ALIGO_USER_ID=
ALIGO_SENDER=
```

## 폴더 구조 (현재)

```
selfbill/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── signup/
│   ├── (main)/
│   │   ├── my-buildings/
│   │   ├── setup/
│   │   ├── rep/[buildingId]/
│   │   │   ├── dashboard/
│   │   │   ├── units/
│   │   │   ├── units-invite/
│   │   │   ├── units-review/
│   │   │   ├── fee-items/
│   │   │   ├── billing-settings/
│   │   │   ├── billing-monthly/
│   │   │   ├── billing-unit-charges/
│   │   │   ├── billing-send/
│   │   │   ├── payments/
│   │   │   ├── bank-account/
│   │   │   ├── plan/
│   │   │   ├── building-setup/
│   │   │   ├── role-change/
│   │   │   └── reports-*/
│   │   └── tenant/[buildingId]/
│   │       ├── dashboard/
│   │       ├── my-bills/
│   │       ├── my-payments/
│   │       └── my-unit/
│   ├── onboarding/
│   ├── tenant-invite-check/
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/          # shadcn/ui (48개 컴포넌트)
│   └── common/      # RepLayout, TenantLayout 등
├── lib/
│   ├── supabase/    # client.ts, server.ts, middleware.ts
│   └── utils.ts
├── hooks/
│   └── use-mobile.tsx
├── types/
│   └── database.ts
├── functions/       # Deno 서버리스 (Aligo SMS)
├── docs/
│   ├── PROJECT.md
│   └── MIGRATION_LOG.md
└── public/
```
