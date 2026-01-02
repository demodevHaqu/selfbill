export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      bill_cycles: {
        Row: {
          id: string;
          building_id: string;
          year: number;
          month: number;
          year_month: string | null;
          due_date: string | null;
          period_start: string | null;
          period_end: string | null;
          is_locked: boolean;
          status: string;
          total_amount: number | null;
          first_sent_at: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          building_id: string;
          year: number;
          month: number;
          year_month?: string | null;
          due_date?: string | null;
          period_start?: string | null;
          period_end?: string | null;
          is_locked: boolean;
          status?: string;
          total_amount?: number | null;
          first_sent_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          building_id?: string;
          year?: number;
          month?: number;
          year_month?: string | null;
          due_date?: string | null;
          period_start?: string | null;
          period_end?: string | null;
          is_locked?: boolean;
          status?: string;
          total_amount?: number | null;
          first_sent_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_bill_cycles_building";
            columns: ["building_id"];
            isOneToOne: false;
            referencedRelation: "buildings";
            referencedColumns: ["id"];
          }
        ];
      };
      bill_item_templates: {
        Row: {
          id: string;
          building_id: string;
          name: string;
          category: string | null;
          amount_type: string | null;
          default_amount: number | null;
          default_months: number | null;
          default_type: string | null;
          default_target_unit_ids: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          building_id: string;
          name: string;
          category?: string | null;
          amount_type?: string | null;
          default_amount?: number | null;
          default_months?: number | null;
          default_type?: string | null;
          default_target_unit_ids?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          building_id?: string;
          name?: string;
          category?: string | null;
          amount_type?: string | null;
          default_amount?: number | null;
          default_months?: number | null;
          default_type?: string | null;
          default_target_unit_ids?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_bill_item_template_building";
            columns: ["building_id"];
            isOneToOne: false;
            referencedRelation: "buildings";
            referencedColumns: ["id"];
          }
        ];
      };
      bill_items: {
        Row: {
          id: string;
          building_id: string;
          bill_item_template_id: string | null;
          bill_cycle_id: string;
          name: string;
          category: string | null;
          amount_total: number | null;
          allocation_method: string | null;
          type: string | null;
          target_unit_ids: string | null;
          unit_amounts: Json | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          building_id: string;
          bill_item_template_id?: string | null;
          bill_cycle_id: string;
          name: string;
          category?: string | null;
          amount_total?: number | null;
          allocation_method?: string | null;
          type?: string | null;
          target_unit_ids?: string | null;
          unit_amounts?: Json | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          building_id?: string;
          bill_item_template_id?: string | null;
          bill_cycle_id?: string;
          name?: string;
          category?: string | null;
          amount_total?: number | null;
          allocation_method?: string | null;
          type?: string | null;
          target_unit_ids?: string | null;
          unit_amounts?: Json | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_bill_items_building";
            columns: ["building_id"];
            isOneToOne: false;
            referencedRelation: "buildings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_bill_items_cycle";
            columns: ["bill_cycle_id"];
            isOneToOne: false;
            referencedRelation: "bill_cycles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_bill_items_template";
            columns: ["bill_item_template_id"];
            isOneToOne: false;
            referencedRelation: "bill_item_templates";
            referencedColumns: ["id"];
          }
        ];
      };
      building_members: {
        Row: {
          id: string;
          building_id: string;
          user_id: string;
          unit_id: string | null;
          user_email: string;
          role: string;
          is_primary_representative: boolean | null;
          status: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          building_id: string;
          user_id: string;
          unit_id?: string | null;
          user_email?: string;
          role?: string;
          is_primary_representative?: boolean | null;
          status?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          building_id?: string;
          user_id?: string;
          unit_id?: string | null;
          user_email?: string;
          role?: string;
          is_primary_representative?: boolean | null;
          status?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fk_building_members_building";
            columns: ["building_id"];
            isOneToOne: false;
            referencedRelation: "buildings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_building_members_unit";
            columns: ["unit_id"];
            isOneToOne: false;
            referencedRelation: "units";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_building_members_user";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "user";
            referencedColumns: ["id"];
          }
        ];
      };
      buildings: {
        Row: {
          id: string;
          name: string | null;
          address: string;
          address_detail: string;
          planned_units_count: number;
          building_units_count: number;
          billing_method: string;
          billing_period_type: string;
          billing_period_start: number;
          billing_period_end: number;
          billing_due_day: number | null;
          late_fee_rate_percent: number | null;
          bank_name: string | null;
          bank_account: string | null;
          bank_holder: string | null;
          billing_monthly_fee_krw: number | null;
          selfbill_plan_confirmed_at: string | null;
          selfbill_auto_bank_name: string | null;
          selfbill_auto_bank_account: string | null;
          selfbill_auto_bank_holder: string | null;
          selfbill_auto_start_date: string | null;
          setup_step: number | null;
          status: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          name?: string | null;
          address: string;
          address_detail: string;
          planned_units_count: number;
          building_units_count: number;
          billing_method?: string;
          billing_period_type?: string;
          billing_period_start: number;
          billing_period_end: number;
          billing_due_day?: number | null;
          late_fee_rate_percent?: number | null;
          bank_name?: string | null;
          bank_account?: string | null;
          bank_holder?: string | null;
          billing_monthly_fee_krw?: number | null;
          selfbill_plan_confirmed_at?: string | null;
          selfbill_auto_bank_name?: string | null;
          selfbill_auto_bank_account?: string | null;
          selfbill_auto_bank_holder?: string | null;
          selfbill_auto_start_date?: string | null;
          setup_step?: number | null;
          status?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          name?: string | null;
          address?: string;
          address_detail?: string;
          planned_units_count?: number;
          building_units_count?: number;
          billing_method?: string;
          billing_period_type?: string;
          billing_period_start?: number;
          billing_period_end?: number;
          billing_due_day?: number | null;
          late_fee_rate_percent?: number | null;
          bank_name?: string | null;
          bank_account?: string | null;
          bank_holder?: string | null;
          billing_monthly_fee_krw?: number | null;
          selfbill_plan_confirmed_at?: string | null;
          selfbill_auto_bank_name?: string | null;
          selfbill_auto_bank_account?: string | null;
          selfbill_auto_bank_holder?: string | null;
          selfbill_auto_start_date?: string | null;
          setup_step?: number | null;
          status?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      invitations: {
        Row: {
          id: string;
          building_id: string;
          unit_id: string;
          tenant_name: string;
          tenant_phone: string;
          status: string | null;
          invited_at: string | null;
          accepted_at: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          building_id: string;
          unit_id: string;
          tenant_name: string;
          tenant_phone: string;
          status?: string | null;
          invited_at?: string | null;
          accepted_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          building_id?: string;
          unit_id?: string;
          tenant_name?: string;
          tenant_phone?: string;
          status?: string | null;
          invited_at?: string | null;
          accepted_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_invitation_building";
            columns: ["building_id"];
            isOneToOne: false;
            referencedRelation: "buildings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_invitation_unit";
            columns: ["unit_id"];
            isOneToOne: false;
            referencedRelation: "units";
            referencedColumns: ["id"];
          }
        ];
      };
      notification_logs: {
        Row: {
          id: string;
          user_id: string;
          building_id: string;
          to_phone: string;
          channel: string;
          event_type: string;
          event_ref_id: string;
          title: string | null;
          body: string | null;
          status: string | null;
          provider_message_id: string | null;
          error_message: string | null;
          sent_at: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          building_id: string;
          to_phone: string;
          channel?: string;
          event_type?: string;
          event_ref_id: string;
          title?: string | null;
          body?: string | null;
          status?: string | null;
          provider_message_id?: string | null;
          error_message?: string | null;
          sent_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          building_id?: string;
          to_phone?: string;
          channel?: string;
          event_type?: string;
          event_ref_id?: string;
          title?: string | null;
          body?: string | null;
          status?: string | null;
          provider_message_id?: string | null;
          error_message?: string | null;
          sent_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_notification_building";
            columns: ["building_id"];
            isOneToOne: false;
            referencedRelation: "buildings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_notification_user";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "user";
            referencedColumns: ["id"];
          }
        ];
      };
      payment_statuses: {
        Row: {
          id: string;
          building_id: string;
          unit_id: string;
          unit_charges_id: string;
          year_month: string;
          status: string | null;
          charged_amount: number | null;
          paid_amount: number | null;
          paid_at: string | null;
          memo: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          building_id: string;
          unit_id: string;
          unit_charges_id: string;
          year_month: string;
          status?: string | null;
          charged_amount?: number | null;
          paid_amount?: number | null;
          paid_at?: string | null;
          memo?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          building_id?: string;
          unit_id?: string;
          unit_charges_id?: string;
          year_month?: string;
          status?: string | null;
          charged_amount?: number | null;
          paid_amount?: number | null;
          paid_at?: string | null;
          memo?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_payment_building";
            columns: ["building_id"];
            isOneToOne: false;
            referencedRelation: "buildings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_payment_unit";
            columns: ["unit_id"];
            isOneToOne: false;
            referencedRelation: "units";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_payment_unit_charges";
            columns: ["unit_charges_id"];
            isOneToOne: false;
            referencedRelation: "unit_charges";
            referencedColumns: ["id"];
          }
        ];
      };
      role_change_requests: {
        Row: {
          id: string;
          building_id: string;
          from_user_id: string | null;
          to_user_id: string | null;
          status: string | null;
          requested_at: string | null;
          responded_at: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          building_id: string;
          from_user_id?: string | null;
          to_user_id?: string | null;
          status?: string | null;
          requested_at?: string | null;
          responded_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          building_id?: string;
          from_user_id?: string | null;
          to_user_id?: string | null;
          status?: string | null;
          requested_at?: string | null;
          responded_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_role_change_building";
            columns: ["building_id"];
            isOneToOne: false;
            referencedRelation: "buildings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_role_change_from_user";
            columns: ["from_user_id"];
            isOneToOne: false;
            referencedRelation: "user";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_role_change_to_user";
            columns: ["to_user_id"];
            isOneToOne: false;
            referencedRelation: "user";
            referencedColumns: ["id"];
          }
        ];
      };
      unit_charges: {
        Row: {
          id: string;
          building_id: string;
          unit_id: string;
          bill_cycle_id: string;
          year_month: string | null;
          amount_total: number | null;
          breakdown_json: Json | null;
          late_fee_amount: number | null;
          after_due_amount: number | null;
          is_sent: boolean | null;
          sent_at: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          building_id: string;
          unit_id: string;
          bill_cycle_id: string;
          year_month?: string | null;
          amount_total?: number | null;
          breakdown_json?: Json | null;
          late_fee_amount?: number | null;
          after_due_amount?: number | null;
          is_sent?: boolean | null;
          sent_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          building_id?: string;
          unit_id?: string;
          bill_cycle_id?: string;
          year_month?: string | null;
          amount_total?: number | null;
          breakdown_json?: Json | null;
          late_fee_amount?: number | null;
          after_due_amount?: number | null;
          is_sent?: boolean | null;
          sent_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_unit_charges_building";
            columns: ["building_id"];
            isOneToOne: false;
            referencedRelation: "buildings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_unit_charges_cycle";
            columns: ["bill_cycle_id"];
            isOneToOne: false;
            referencedRelation: "bill_cycles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fk_unit_charges_unit";
            columns: ["unit_id"];
            isOneToOne: false;
            referencedRelation: "units";
            referencedColumns: ["id"];
          }
        ];
      };
      units: {
        Row: {
          id: string;
          building_id: string;
          dong: string;
          ho: string;
          floor: string;
          unit_name: string;
          tenant_name: string;
          tenant_phone: string;
          tenant_email: string;
          is_owner: boolean | null;
          residents_count: number | null;
          move_in_date: string | null;
          car_count: number | null;
          car_numbers: string | null;
          share_ratio: number | null;
          needs_review: boolean | null;
          status: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          building_id: string;
          dong: string;
          ho: string;
          floor: string;
          unit_name: string;
          tenant_name: string;
          tenant_phone: string;
          tenant_email: string;
          is_owner?: boolean | null;
          residents_count?: number | null;
          move_in_date?: string | null;
          car_count?: number | null;
          car_numbers?: string | null;
          share_ratio?: number | null;
          needs_review?: boolean | null;
          status?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          building_id?: string;
          dong?: string;
          ho?: string;
          floor?: string;
          unit_name?: string;
          tenant_name?: string;
          tenant_phone?: string;
          tenant_email?: string;
          is_owner?: boolean | null;
          residents_count?: number | null;
          move_in_date?: string | null;
          car_count?: number | null;
          car_numbers?: string | null;
          share_ratio?: number | null;
          needs_review?: boolean | null;
          status?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fk_units_building";
            columns: ["building_id"];
            isOneToOne: false;
            referencedRelation: "buildings";
            referencedColumns: ["id"];
          }
        ];
      };
      user: {
        Row: {
          id: string;
          name: string;
          email: string;
          phone: string;
          auth_provider: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          email: string;
          phone: string;
          auth_provider?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          phone?: string;
          auth_provider?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

// Helper types
export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type InsertTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type UpdateTables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];

// Convenience types
export type User = Tables<"user">;
export type Building = Tables<"buildings">;
export type BuildingMember = Tables<"building_members">;
export type Unit = Tables<"units">;
export type BillItemTemplate = Tables<"bill_item_templates">;
export type BillCycle = Tables<"bill_cycles">;
export type BillItem = Tables<"bill_items">;
export type UnitCharge = Tables<"unit_charges">;
export type PaymentStatus = Tables<"payment_statuses">;
export type NotificationLog = Tables<"notification_logs">;
export type Invitation = Tables<"invitations">;
export type RoleChangeRequest = Tables<"role_change_requests">;

// Status type constants (한국어 값들)
export const BuildingStatus = {
  ACTIVE: "운영 중",
  INACTIVE: "운영 중지",
  DELETED: "삭제됨",
} as const;

export const BillingMethod = {
  MONTHLY: "월별",
  QUARTERLY: "분기별",
  SEMIANNUAL: "반기별",
  ANNUAL: "연별",
} as const;

export const BillingPeriodType = {
  CURRENT_MONTH: "당월",
  NEXT_MONTH: "익월",
} as const;

export const MemberRole = {
  REP: "대표자",
  VICE_REP: "부대표자",
  MEMBER: "일반 회원",
} as const;

export const MemberStatus = {
  ACTIVE: "활성",
  INACTIVE: "비활성",
  WITHDRAWN: "탈퇴",
} as const;

export const UnitStatus = {
  ACTIVE: "정상 세대",
  MOVED_OUT: "퇴거",
  VACANT: "공실",
} as const;

export const BillCycleStatus = {
  DRAFT: "생성 중",
  SENT: "발송 완료",
  CLOSED: "마감",
} as const;

export const BillItemType = {
  COMMON: "공용",
  INDIVIDUAL: "개별",
  DISCOUNT: "할인",
  OTHER: "기타",
} as const;

export const PaymentStatusType = {
  UNPAID: "미납",
  PAID: "완납",
  PARTIAL: "부분납부",
  OVERDUE: "연체",
} as const;

export const InvitationStatus = {
  PENDING: "초대 전",
  INVITED: "초대 완료",
  ACCEPTED: "수락",
  REJECTED: "거부",
} as const;

export const RoleChangeStatus = {
  REQUESTED: "요청",
  APPROVED: "승인",
  REJECTED: "거부",
  CANCELLED: "취소",
} as const;

export const NotificationChannel = {
  SMS: "sms",
  KAKAO: "kakao",
  EMAIL: "email",
  PUSH: "push",
} as const;

export const NotificationEventType = {
  BILL_SENT: "청구서 발송",
  PAYMENT_COMPLETE: "결제 완료",
  OVERDUE_NOTICE: "연체 알림",
  ANNOUNCEMENT: "공지사항",
} as const;

export const NotificationStatus = {
  SENT: "발송 완료",
  FAILED: "발송 실패",
  PENDING: "발송 대기",
} as const;

export const AuthProvider = {
  KAKAO: "kakao",
  NAVER: "naver",
  GOOGLE: "google",
  APPLE: "apple",
} as const;
