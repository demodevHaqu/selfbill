# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SelfBill is a Korean building management billing application built on the Base44 platform. It allows building representatives (대표자) to manage units, tenants, and monthly billing, while tenants (입주자) can view their bills and payment status.

## Commands

- `npm run dev` - Start Vite development server
- `npm run build` - Production build
- `npm run lint` - ESLint check (quiet mode)
- `npm run lint:fix` - ESLint auto-fix
- `npm run typecheck` - TypeScript type checking via jsconfig.json

## Architecture

### Base44 Platform Integration

This is a Base44 platform app using `@base44/sdk`. The SDK client is configured in `src/api/base44Client.js` with app parameters loaded from `src/lib/app-params.js` (reads from URL params or localStorage).

**Entities** are accessed via `base44.entities.<EntityName>`:
- Building, BuildingMember, Unit, Invitation
- FeeItem, UnitFee, BillCycle, PaymentStatus

**Integrations** are in `src/api/integrations.js`:
- InvokeLLM, SendEmail, SendSMS, UploadFile, GenerateImage, ExtractDataFromUploadedFile

**Serverless Functions** are in `functions/` directory (Deno runtime with TypeScript).

### Routing & Pages

Pages are configured in `src/pages.config.js` which exports all page components and sets `Onboarding` as the main page. The App component (`src/App.jsx`) uses React Router with a shared Layout wrapper.

Navigation uses `createPageUrl()` from `src/utils/index.ts` - example: `createPageUrl("RepDashboard?buildingId=123")`.

### Two User Roles

- **Rep (대표자)**: Building manager pages prefixed with `Rep*` (RepDashboard, RepUnits, RepBillingSettings, etc.)
- **Tenant (입주자)**: Tenant pages prefixed with `Tenant*` (TenantDashboard, TenantMyBills, TenantMyPayments, etc.)

### Authentication & Authorization

- `src/lib/AuthContext.jsx` provides `useAuth()` hook for auth state
- `src/components/common/useBuildingAuth.jsx` hook validates building access and role permissions
- Building access is controlled via BuildingMember entity with role-based checks

### Component Structure

- `src/components/ui/` - shadcn/ui components (do not modify)
- `src/components/common/` - Shared app components (RepLayout, TenantLayout, useBuildingAuth, etc.)
- Pages use TanStack Query for data fetching via `@tanstack/react-query`

### Styling

Uses Tailwind CSS with custom CSS variables defined in `src/Layout.jsx`:
- Primary color system: `--color-primary` (#2F6F4F green)
- Legacy blue classes are mapped to green variants
- Custom utility classes: `.btn-primary`, `.card-rounded`

## Environment Variables

Aligo SMS integration requires (set in Base44 Functions runtime):
- `ALIGO_API_KEY`
- `ALIGO_USER_ID`
- `ALIGO_SENDER`

## ESLint Configuration

ESLint is configured to check only:
- `src/components/**/*.{js,jsx}` (excluding `src/components/ui/`)
- `src/pages/**/*.{js,jsx}`
- `src/Layout.jsx`

Ignored directories: `src/lib/`, `src/api/`
