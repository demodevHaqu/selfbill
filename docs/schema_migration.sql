-- ============================================
-- SelfBill Database Schema Migration
-- ============================================
-- 1. Primary Key 컬럼명 변경: Key → id
-- 2. buildings 테이블에 name 컬럼 추가
-- ============================================
-- 주의: 이 스크립트는 순서대로 실행해야 합니다.
-- Supabase SQL Editor에서 실행하세요.
-- ============================================

-- ============================================
-- STEP 1: Foreign Key 제약조건 삭제
-- ============================================

-- bill_cycles
ALTER TABLE public.bill_cycles DROP CONSTRAINT IF EXISTS fk_bill_cycles_building;

-- bill_item_templates
ALTER TABLE public.bill_item_templates DROP CONSTRAINT IF EXISTS fk_bill_item_template_building;

-- bill_items
ALTER TABLE public.bill_items DROP CONSTRAINT IF EXISTS fk_bill_items_building;
ALTER TABLE public.bill_items DROP CONSTRAINT IF EXISTS fk_bill_items_template;
ALTER TABLE public.bill_items DROP CONSTRAINT IF EXISTS fk_bill_items_cycle;

-- building_members
ALTER TABLE public.building_members DROP CONSTRAINT IF EXISTS fk_building_members_building;
ALTER TABLE public.building_members DROP CONSTRAINT IF EXISTS fk_building_members_user;
ALTER TABLE public.building_members DROP CONSTRAINT IF EXISTS fk_building_members_unit;

-- invitations
ALTER TABLE public.invitations DROP CONSTRAINT IF EXISTS fk_invitation_building;
ALTER TABLE public.invitations DROP CONSTRAINT IF EXISTS fk_invitation_unit;

-- notification_logs
ALTER TABLE public.notification_logs DROP CONSTRAINT IF EXISTS fk_notification_user;
ALTER TABLE public.notification_logs DROP CONSTRAINT IF EXISTS fk_notification_building;

-- payment_statuses
ALTER TABLE public.payment_statuses DROP CONSTRAINT IF EXISTS fk_payment_building;
ALTER TABLE public.payment_statuses DROP CONSTRAINT IF EXISTS fk_payment_unit;
ALTER TABLE public.payment_statuses DROP CONSTRAINT IF EXISTS fk_payment_unit_charges;

-- role_change_requests
ALTER TABLE public.role_change_requests DROP CONSTRAINT IF EXISTS fk_role_change_building;
ALTER TABLE public.role_change_requests DROP CONSTRAINT IF EXISTS fk_role_change_from_user;
ALTER TABLE public.role_change_requests DROP CONSTRAINT IF EXISTS fk_role_change_to_user;

-- unit_charges
ALTER TABLE public.unit_charges DROP CONSTRAINT IF EXISTS fk_unit_charges_building;
ALTER TABLE public.unit_charges DROP CONSTRAINT IF EXISTS fk_unit_charges_unit;
ALTER TABLE public.unit_charges DROP CONSTRAINT IF EXISTS fk_unit_charges_cycle;

-- units
ALTER TABLE public.units DROP CONSTRAINT IF EXISTS fk_units_building;

-- ============================================
-- STEP 2: Primary Key 제약조건 삭제
-- ============================================

ALTER TABLE public.bill_cycles DROP CONSTRAINT IF EXISTS bill_cycles_pkey;
ALTER TABLE public.bill_item_templates DROP CONSTRAINT IF EXISTS bill_item_templates_pkey;
ALTER TABLE public.bill_items DROP CONSTRAINT IF EXISTS bill_items_pkey;
ALTER TABLE public.building_members DROP CONSTRAINT IF EXISTS building_members_pkey;
ALTER TABLE public.buildings DROP CONSTRAINT IF EXISTS buildings_pkey;
ALTER TABLE public.invitations DROP CONSTRAINT IF EXISTS invitations_pkey;
ALTER TABLE public.notification_logs DROP CONSTRAINT IF EXISTS notification_logs_pkey;
ALTER TABLE public.payment_statuses DROP CONSTRAINT IF EXISTS payment_statuses_pkey;
ALTER TABLE public.role_change_requests DROP CONSTRAINT IF EXISTS role_change_requests_pkey;
ALTER TABLE public.unit_charges DROP CONSTRAINT IF EXISTS unit_charges_pkey;
ALTER TABLE public.units DROP CONSTRAINT IF EXISTS units_pkey;
ALTER TABLE public.user DROP CONSTRAINT IF EXISTS user_pkey;

-- ============================================
-- STEP 3: 컬럼명 변경 Key → id
-- ============================================

ALTER TABLE public.bill_cycles RENAME COLUMN "Key" TO id;
ALTER TABLE public.bill_item_templates RENAME COLUMN "Key" TO id;
ALTER TABLE public.bill_items RENAME COLUMN "Key" TO id;
ALTER TABLE public.building_members RENAME COLUMN "Key" TO id;
ALTER TABLE public.buildings RENAME COLUMN "Key" TO id;
ALTER TABLE public.invitations RENAME COLUMN "Key" TO id;
ALTER TABLE public.notification_logs RENAME COLUMN "Key" TO id;
ALTER TABLE public.payment_statuses RENAME COLUMN "Key" TO id;
ALTER TABLE public.role_change_requests RENAME COLUMN "Key" TO id;
ALTER TABLE public.unit_charges RENAME COLUMN "Key" TO id;
ALTER TABLE public.units RENAME COLUMN "Key" TO id;
ALTER TABLE public.user RENAME COLUMN "Key" TO id;

-- ============================================
-- STEP 4: Primary Key 제약조건 재생성
-- ============================================

ALTER TABLE public.bill_cycles ADD CONSTRAINT bill_cycles_pkey PRIMARY KEY (id);
ALTER TABLE public.bill_item_templates ADD CONSTRAINT bill_item_templates_pkey PRIMARY KEY (id);
ALTER TABLE public.bill_items ADD CONSTRAINT bill_items_pkey PRIMARY KEY (id);
ALTER TABLE public.building_members ADD CONSTRAINT building_members_pkey PRIMARY KEY (id);
ALTER TABLE public.buildings ADD CONSTRAINT buildings_pkey PRIMARY KEY (id);
ALTER TABLE public.invitations ADD CONSTRAINT invitations_pkey PRIMARY KEY (id);
ALTER TABLE public.notification_logs ADD CONSTRAINT notification_logs_pkey PRIMARY KEY (id);
ALTER TABLE public.payment_statuses ADD CONSTRAINT payment_statuses_pkey PRIMARY KEY (id);
ALTER TABLE public.role_change_requests ADD CONSTRAINT role_change_requests_pkey PRIMARY KEY (id);
ALTER TABLE public.unit_charges ADD CONSTRAINT unit_charges_pkey PRIMARY KEY (id);
ALTER TABLE public.units ADD CONSTRAINT units_pkey PRIMARY KEY (id);
ALTER TABLE public.user ADD CONSTRAINT user_pkey PRIMARY KEY (id);

-- ============================================
-- STEP 5: Foreign Key 제약조건 재생성
-- ============================================

-- bill_cycles
ALTER TABLE public.bill_cycles
  ADD CONSTRAINT fk_bill_cycles_building
  FOREIGN KEY (building_id) REFERENCES public.buildings(id);

-- bill_item_templates
ALTER TABLE public.bill_item_templates
  ADD CONSTRAINT fk_bill_item_template_building
  FOREIGN KEY (building_id) REFERENCES public.buildings(id);

-- bill_items
ALTER TABLE public.bill_items
  ADD CONSTRAINT fk_bill_items_building
  FOREIGN KEY (building_id) REFERENCES public.buildings(id);
ALTER TABLE public.bill_items
  ADD CONSTRAINT fk_bill_items_template
  FOREIGN KEY (bill_item_template_id) REFERENCES public.bill_item_templates(id);
ALTER TABLE public.bill_items
  ADD CONSTRAINT fk_bill_items_cycle
  FOREIGN KEY (bill_cycle_id) REFERENCES public.bill_cycles(id);

-- building_members
ALTER TABLE public.building_members
  ADD CONSTRAINT fk_building_members_building
  FOREIGN KEY (building_id) REFERENCES public.buildings(id);
ALTER TABLE public.building_members
  ADD CONSTRAINT fk_building_members_user
  FOREIGN KEY (user_id) REFERENCES public.user(id);
ALTER TABLE public.building_members
  ADD CONSTRAINT fk_building_members_unit
  FOREIGN KEY (unit_id) REFERENCES public.units(id);

-- invitations
ALTER TABLE public.invitations
  ADD CONSTRAINT fk_invitation_building
  FOREIGN KEY (building_id) REFERENCES public.buildings(id);
ALTER TABLE public.invitations
  ADD CONSTRAINT fk_invitation_unit
  FOREIGN KEY (unit_id) REFERENCES public.units(id);

-- notification_logs
ALTER TABLE public.notification_logs
  ADD CONSTRAINT fk_notification_user
  FOREIGN KEY (user_id) REFERENCES public.user(id);
ALTER TABLE public.notification_logs
  ADD CONSTRAINT fk_notification_building
  FOREIGN KEY (building_id) REFERENCES public.buildings(id);

-- payment_statuses
ALTER TABLE public.payment_statuses
  ADD CONSTRAINT fk_payment_building
  FOREIGN KEY (building_id) REFERENCES public.buildings(id);
ALTER TABLE public.payment_statuses
  ADD CONSTRAINT fk_payment_unit
  FOREIGN KEY (unit_id) REFERENCES public.units(id);
ALTER TABLE public.payment_statuses
  ADD CONSTRAINT fk_payment_unit_charges
  FOREIGN KEY (unit_charges_id) REFERENCES public.unit_charges(id);

-- role_change_requests
ALTER TABLE public.role_change_requests
  ADD CONSTRAINT fk_role_change_building
  FOREIGN KEY (building_id) REFERENCES public.buildings(id);
ALTER TABLE public.role_change_requests
  ADD CONSTRAINT fk_role_change_from_user
  FOREIGN KEY (from_user_id) REFERENCES public.user(id);
ALTER TABLE public.role_change_requests
  ADD CONSTRAINT fk_role_change_to_user
  FOREIGN KEY (to_user_id) REFERENCES public.user(id);

-- unit_charges
ALTER TABLE public.unit_charges
  ADD CONSTRAINT fk_unit_charges_building
  FOREIGN KEY (building_id) REFERENCES public.buildings(id);
ALTER TABLE public.unit_charges
  ADD CONSTRAINT fk_unit_charges_unit
  FOREIGN KEY (unit_id) REFERENCES public.units(id);
ALTER TABLE public.unit_charges
  ADD CONSTRAINT fk_unit_charges_cycle
  FOREIGN KEY (bill_cycle_id) REFERENCES public.bill_cycles(id);

-- units
ALTER TABLE public.units
  ADD CONSTRAINT fk_units_building
  FOREIGN KEY (building_id) REFERENCES public.buildings(id);

-- ============================================
-- STEP 6: buildings 테이블에 name 컬럼 추가
-- ============================================

ALTER TABLE public.buildings
  ADD COLUMN name text;

-- name 컬럼에 코멘트 추가
COMMENT ON COLUMN public.buildings.name IS '건물/공동주택 이름';

-- ============================================
-- STEP 7: NOT NULL 필드 기본값 허용으로 변경 (선택사항)
-- ============================================
-- 초기 설정 시에는 이 값들이 없으므로 NULL 허용하거나 기본값 설정

-- selfbill 관련 필드들을 NULL 허용으로 변경
ALTER TABLE public.buildings
  ALTER COLUMN selfbill_plan_confirmed_at DROP NOT NULL;

ALTER TABLE public.buildings
  ALTER COLUMN selfbill_auto_bank_name DROP NOT NULL;

ALTER TABLE public.buildings
  ALTER COLUMN selfbill_auto_bank_account DROP NOT NULL;

ALTER TABLE public.buildings
  ALTER COLUMN selfbill_auto_bank_holder DROP NOT NULL;

ALTER TABLE public.buildings
  ALTER COLUMN selfbill_auto_start_date DROP NOT NULL;

-- building_members의 unit_id를 NULL 허용으로 변경 (대표자는 처음에 세대 없이 등록)
-- 먼저 FK 제약조건 삭제
ALTER TABLE public.building_members DROP CONSTRAINT IF EXISTS fk_building_members_unit;

-- NULL 허용으로 변경
ALTER TABLE public.building_members
  ALTER COLUMN unit_id DROP NOT NULL;

-- FK 제약조건 재생성 (NULL 허용)
ALTER TABLE public.building_members
  ADD CONSTRAINT fk_building_members_unit
  FOREIGN KEY (unit_id) REFERENCES public.units(id);

-- ============================================
-- 완료!
-- ============================================
-- 이제 다음을 실행하여 TypeScript 타입을 재생성하세요:
-- npx supabase gen types typescript --project-id <project-id> > types/database.ts
-- ============================================
