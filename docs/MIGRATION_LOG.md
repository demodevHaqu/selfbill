# SelfBill Next.js 15 마이그레이션 로그

## 마이그레이션 일자
2026-01-02

## 개요
Base44 플랫폼 기반 Vite/React 앱을 Next.js 15 App Router + Supabase로 마이그레이션 완료.

---

## 1. 프로젝트 구조 변경

### Before (Vite)
```
src/
├── api/
├── components/
│   ├── ui/           # shadcn/ui (JSX)
│   └── common/
├── lib/
├── pages/            # React Router 페이지들
└── main.jsx
```

### After (Next.js 15)
```
app/
├── (auth)/
│   ├── login/
│   └── signup/
├── (main)/
│   ├── my-buildings/
│   ├── setup/
│   ├── rep/[buildingId]/
│   │   ├── dashboard/
│   │   ├── units/
│   │   ├── fee-items/
│   │   ├── billing-*/
│   │   └── payments/
│   └── tenant/[buildingId]/
│       ├── dashboard/
│       ├── my-bills/
│       ├── my-payments/
│       └── my-unit/
├── onboarding/
└── tenant-invite-check/
components/
├── ui/               # shadcn/ui (TSX)
└── common/
lib/
├── supabase/
│   ├── client.ts
│   ├── server.ts
│   └── middleware.ts
└── utils.ts
types/
└── database.ts
```

---

## 2. UI 컴포넌트 라이브러리 복원

### 복원된 컴포넌트 (48개)
모든 shadcn/ui 컴포넌트를 JSX에서 TSX로 변환하여 복원:

| 카테고리 | 컴포넌트 |
|---------|---------|
| 기본 입력 | button, input, textarea, label, checkbox, radio-group, select, switch, slider |
| 레이아웃 | card, separator, tabs, accordion, collapsible, resizable |
| 오버레이 | dialog, alert-dialog, sheet, drawer, popover, hover-card, tooltip |
| 네비게이션 | navigation-menu, menubar, dropdown-menu, context-menu, breadcrumb |
| 피드백 | alert, badge, progress, skeleton, toast, toaster, sonner |
| 데이터 | table, calendar, form, command, pagination |
| 기타 | avatar, scroll-area, aspect-ratio, toggle, toggle-group, input-otp, carousel, chart, sidebar |

### 설치된 의존성

```bash
# Radix UI 프리미티브
npm install @radix-ui/react-slot @radix-ui/react-checkbox @radix-ui/react-dialog \
  @radix-ui/react-label @radix-ui/react-progress @radix-ui/react-select \
  @radix-ui/react-separator @radix-ui/react-tabs @radix-ui/react-dropdown-menu \
  @radix-ui/react-popover @radix-ui/react-scroll-area @radix-ui/react-avatar \
  @radix-ui/react-switch @radix-ui/react-radio-group @radix-ui/react-slider \
  @radix-ui/react-tooltip @radix-ui/react-toggle @radix-ui/react-toggle-group \
  @radix-ui/react-accordion @radix-ui/react-collapsible @radix-ui/react-alert-dialog \
  @radix-ui/react-hover-card @radix-ui/react-context-menu @radix-ui/react-aspect-ratio \
  @radix-ui/react-menubar @radix-ui/react-navigation-menu

# 기타 UI 라이브러리
npm install embla-carousel-react react-day-picker react-hook-form \
  @hookform/resolvers zod vaul cmdk sonner input-otp recharts \
  react-resizable-panels next-themes
```

---

## 3. 호환성 수정 사항

### 3.1 react-day-picker v9 API 변경
```tsx
// Before (v8)
components={{
  IconLeft: () => <ChevronLeft />,
  IconRight: () => <ChevronRight />,
}}

// After (v9)
components={{
  Chevron: ({ orientation }) =>
    orientation === "left" ? <ChevronLeft /> : <ChevronRight />,
}}
```

### 3.2 react-resizable-panels v4 API 변경
```tsx
// Before
import * as ResizablePrimitive from "react-resizable-panels"
<ResizablePrimitive.PanelGroup />
<ResizablePrimitive.PanelResizeHandle />

// After
import { Group, Panel, Separator } from "react-resizable-panels"
<Group />
<Separator />
```

### 3.3 Supabase 클라이언트 타입
```typescript
// 타입 불일치로 인해 untyped 클라이언트 사용
// TODO: 타입 재생성 필요
// npx supabase gen types typescript --project-id <project-id>
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

### 3.4 useSearchParams Suspense 경계
```tsx
// Next.js 15에서는 useSearchParams를 Suspense로 감싸야 함
function PageContent() {
  const searchParams = useSearchParams()
  // ...
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <PageContent />
    </Suspense>
  )
}
```

---

## 4. 라우팅 변경

### 삭제된 라우트
- `/buildings/new` → `/setup`으로 통합

### 변경된 라우트
| Before | After |
|--------|-------|
| `/buildings` | `/my-buildings` |
| `/buildings/new` | `/setup` |

### 미들웨어 보호 라우트
```typescript
const isProtectedRoute =
  path.startsWith("/rep") ||
  path.startsWith("/tenant") ||
  path.startsWith("/my-buildings") ||
  path.startsWith("/setup");
```

---

## 5. 설정 파일 변경

### tsconfig.json
```json
{
  "exclude": ["node_modules", "src", "functions"]
}
```
- `src/` 폴더 제외 (구 Vite 파일)
- `functions/` 폴더 제외 (Deno 서버리스 함수)

### next.config.ts
```typescript
const nextConfig: NextConfig = {
  // typedRoutes 비활성화 (동적 라우트 패턴과 호환 문제)
};
```

---

## 6. 삭제된 파일/폴더

- `src/` - 구 Vite 소스 코드 전체
- `vite.config.js`
- `eslint.config.js`
- `index.html`
- `jsconfig.json`
- `pnpm-lock.yaml`
- `postcss.config.js`

---

## 7. 빌드 결과

```
Route (app)                                  Size     First Load JS
┌ ○ /                                        179 B           109 kB
├ ○ /login                                   1.71 kB         164 kB
├ ○ /my-buildings                            2.64 kB         175 kB
├ ○ /setup                                   11.8 kB         209 kB
├ ƒ /rep/[buildingId]/dashboard              179 B           109 kB
├ ƒ /rep/[buildingId]/units                  3.07 kB         189 kB
├ ƒ /tenant/[buildingId]/dashboard           6.01 kB         175 kB
└ ... (총 28개 라우트)

○  (Static)   정적 프리렌더링
ƒ  (Dynamic)  동적 서버 렌더링
```

---

## 8. Setup Wizard 수정 (2026-01-02)

### 문제
`/setup` 페이지에서 Step 1 저장 시 "Error saving step 1: {}" 오류 발생

### 원인
`buildings` 테이블에 필수 필드들이 누락됨:
- `selfbill_plan_confirmed_at`
- `selfbill_auto_bank_name`
- `selfbill_auto_bank_account`
- `selfbill_auto_bank_holder`
- `selfbill_auto_start_date`

`building_members` 테이블에서 `unit_id`가 필수이나, Step 1에서는 세대가 아직 생성되지 않음

### 해결
```tsx
// app/(main)/setup/page.tsx - saveStep1 함수
.insert({
  // ... 기존 필드
  // Required fields with placeholder values (updated later)
  selfbill_plan_confirmed_at: '',
  selfbill_auto_bank_name: '',
  selfbill_auto_bank_account: '',
  selfbill_auto_bank_holder: '',
  selfbill_auto_start_date: '',
})

// building_members 생성 시
.insert({
  building_id: bldgId,
  user_id: user?.id,
  unit_id: '', // Placeholder - will be updated in step 3
  role: '대표자',
  is_primary_representative: true,
  status: '활성',
})
```

또한 오류 메시지 개선:
```tsx
alert(`건물 등록 실패: ${error.message || JSON.stringify(error)}`)
```

---

## 9. 알려진 이슈 및 TODO

### 해결 필요
1. **Supabase 타입 재생성**
   ```bash
   npx supabase gen types typescript --project-id <project-id> > types/database.ts
   ```

2. **Edge Runtime 경고**
   - Supabase realtime-js의 process.versions 사용
   - 미들웨어에서 경고 발생 (기능에는 영향 없음)

3. **building_members.unit_id**
   - 현재 빈 문자열로 임시 저장
   - DB 스키마에서 NULL 허용하거나 Step 3에서만 생성하도록 변경 필요

### 향후 개선
- [ ] 타입 안전성 강화 (Supabase 타입 재생성 후)
- [ ] typedRoutes 재활성화 검토
- [ ] 컴포넌트 최적화 (React.memo, useMemo 등)
- [ ] 에러 바운더리 추가
- [ ] building_members 생성 로직 개선

---

## 10. 참고 명령어

```bash
# 개발 서버
npm run dev

# 프로덕션 빌드
npm run build

# 타입 체크
npm run typecheck

# Supabase 타입 생성
npx supabase gen types typescript --project-id <project-id> > types/database.ts
```
