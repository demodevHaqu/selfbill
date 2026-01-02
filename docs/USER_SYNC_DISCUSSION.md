# Supabase Auth ↔ User 테이블 동기화 논의

## 현재 상태

### 문제 상황
- Supabase Auth (`auth.users`)와 커스텀 `public.user` 테이블이 별도로 존재
- `building_members.user_id`가 `public.user.id`를 FK로 참조
- Auth에서 회원가입해도 `public.user`에는 레코드가 생성되지 않음

### 현재 임시 해결책
`app/(main)/setup/page.tsx`의 `completeSetup()` 함수에서:
```typescript
// user 테이블에 현재 사용자 존재 확인 및 생성
const { data: existingUser } = await supabase
  .from('user')
  .select('id')
  .eq('id', user?.id)
  .single()

if (!existingUser) {
  await supabase.from('user').insert({
    id: user?.id,
    name: units[0]?.tenant_name || '대표자',
    email: user?.email || '',
    phone: units[0]?.tenant_phone || '',
  })
}
```

### 임시 해결책의 문제점
1. setup 페이지 이전에 다른 페이지 접근 시 FK 에러 발생 가능
2. user 생성 로직이 setup 페이지에 종속됨
3. 단일 책임 원칙 위반 (setup 페이지가 user 생성까지 담당)

---

## 해결 방안 비교

### 방안 1: Database Trigger (권장)

**장점:**
- 회원가입 즉시 자동 동기화
- 코드 수정 불필요
- 누락 가능성 없음

**단점:**
- DB 레벨 로직 관리 필요
- 디버깅이 상대적으로 어려움

**구현:**
```sql
-- Supabase SQL Editor에서 실행
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user (id, email, name, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 트리거 생성
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

**기존 사용자 마이그레이션:**
```sql
-- 이미 존재하는 auth.users를 public.user에 동기화
INSERT INTO public.user (id, email, name, phone)
SELECT
  id,
  email,
  COALESCE(raw_user_meta_data->>'name', ''),
  COALESCE(raw_user_meta_data->>'phone', '')
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.user);
```

---

### 방안 2: 회원가입 페이지에서 처리

**장점:**
- 명시적인 코드 흐름
- 디버깅 용이

**단점:**
- 회원가입 로직 수정 필요
- Social login (카카오, 네이버 등) 처리 복잡

**구현 위치:** `app/(auth)/signup/page.tsx`
```typescript
const handleSignup = async () => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name, phone }
    }
  })

  if (data.user) {
    // public.user 테이블에도 생성
    await supabase.from('user').insert({
      id: data.user.id,
      email: data.user.email,
      name,
      phone,
    })
  }
}
```

---

### 방안 3: 미들웨어/레이아웃에서 처리

**장점:**
- 모든 protected route에서 자동 확인
- 누락 방지

**단점:**
- 매 요청마다 DB 조회 (성능 이슈)
- 불필요한 중복 체크

**구현 위치:** `app/(main)/layout.tsx` 또는 `middleware.ts`
```typescript
// 로그인된 사용자 확인 후
const { data: existingUser } = await supabase
  .from('user')
  .select('id')
  .eq('id', authUser.id)
  .single()

if (!existingUser) {
  await supabase.from('user').insert({
    id: authUser.id,
    email: authUser.email,
    name: '',
    phone: '',
  })
}
```

---

### 방안 4: FK 제약조건 제거

**장점:**
- 가장 간단한 해결책

**단점:**
- 데이터 무결성 약화
- orphan 레코드 발생 가능

**구현:**
```sql
ALTER TABLE public.building_members
  DROP CONSTRAINT fk_building_members_user;
```

---

## 추가 고려사항

### 1. user 테이블이 필요한 이유?
- Supabase Auth의 `auth.users`는 직접 조회가 제한적
- 추가 사용자 정보 저장 필요 (name, phone 등)
- 다른 테이블에서 FK 참조 필요

### 2. Social Login 고려
- 카카오, 네이버 등 OAuth 로그인 시에도 동일하게 처리 필요
- Trigger 방식이 가장 일관성 있음

### 3. user 테이블 스키마
```sql
CREATE TABLE public.user (
  id uuid PRIMARY KEY,           -- auth.users.id와 동일
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text NOT NULL UNIQUE,
  auth_provider text DEFAULT 'email',
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);
```

---

## 결론 및 권장사항

| 방안 | 복잡도 | 안정성 | 권장도 |
|------|--------|--------|--------|
| DB Trigger | 중 | 높음 | ⭐⭐⭐ |
| 회원가입 페이지 | 중 | 중 | ⭐⭐ |
| 미들웨어 | 높음 | 중 | ⭐ |
| FK 제거 | 낮음 | 낮음 | ❌ |

**권장:** Database Trigger 방식
- 가장 안정적이고 누락 없음
- Social login 포함 모든 가입 방식에 대응
- 애플리케이션 코드 수정 최소화

---

## TODO
- [ ] 방안 결정
- [ ] 구현
- [ ] 기존 auth.users → public.user 마이그레이션
- [ ] setup 페이지의 임시 코드 제거
