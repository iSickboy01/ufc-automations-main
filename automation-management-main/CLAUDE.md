# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Common Commands

**Development:**

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

**Database:**

- `npm run seed` - Seed database using ts-node with tsconfig.seed.json
- Database schema is located at `supabase/schema.sql`

**UI Components:**

- Uses shadcn/ui components - run `npm run shadcn` to add new components
- Components are in `src/components/ui/`

## Architecture Overview

### Tech Stack

- **Framework:** Next.js 15 with App Router (`src/app/` directory structure)
- **Database:** Supabase with PostgreSQL
- **Workflow Engine:** Inngest with @inngest/workflow-kit for automated workflows
- **Email Editor:** TipTap rich text editor
- **UI:** shadcn/ui components with Tailwind CSS
- **Styling:** Tailwind CSS with custom utilities

### Core Domain Areas

**1. Email Templates System**

- Rich email template editor with TipTap (`src/components/email-component/editor/`)
- Template variable system supporting `{{contact.variableName}}` format
- Background/styling customization (`src/app/api/templates/[id]/background/`)
- Header/footer configuration (`src/app/api/templates/[id]/header-footer/`)
- Template folders for organization
- Preview functionality with variable data

**2. Automation Workflows**

- Visual workflow editor using @xyflow/react (`src/components/automation-editor/`)
- Custom workflow actions with Inngest (`src/lib/inngest/workflowActionHandlers.ts`)
- Form submission triggers (`src/app/api/forms/*/route.ts`)
- Workflow execution debugging enabled in `src/lib/inngest/workflow.ts`

**3. Forms System**

- Hardcoded form templates in `src/app/dashboard/forms/*/page.tsx`
- Form submission handlers trigger workflows
- Supported forms: Corporate Wellness, 5-Day Pass, Decision Makers, Employee Key Management, New Member

**4. Database Schema**
Key tables:

- `email_template` - Email templates with TipTap content
- `universal_variable` - Reusable template variables
- `template_variable_usage` - Links variables to templates
- `email_template_background` - Template styling
- `email_template_header_footer` - Header/footer settings
- `template_folder` - Template organization

### Key Patterns

**Client/Server Architecture:**

- Supabase client: `src/lib/supabase/client.ts` (browser)
- Supabase server: `src/lib/supabase/server.ts` (server-side)
- Type safety with generated types: `src/lib/supabase/database.types.ts`

**API Routes:**

- Follow Next.js App Router patterns (`src/app/api/*/route.ts`)
- Consistent error handling and response formatting
- Form submissions trigger Inngest workflows

**Component Organization:**

- Dashboard layout with sidebar navigation (`src/components/dashboard/`)
- Email editor components modularized by functionality
- UI components follow shadcn/ui patterns
- Custom workflow editor components in `src/components/automation-editor/`

**Styling:**

- Uses CSS-in-JS for email HTML generation (inline styles for email compatibility)
- Tailwind for UI components
- Email templates use inline styles for client compatibility

### Environment Setup

Required environment variables:

- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- SendGrid credentials for email sending

### Development Notes

**Email Template Variables:**

- Use `{{contact.variableName}}` format in templates
- Variable replacement handled in `src/lib/utils.ts:replaceTemplateVariables()`
- Support for case-insensitive matching and alternative key formats

**Workflow Actions:**

- Custom actions defined in `src/lib/custom-actions/`
- Action handlers in `src/lib/inngest/workflowActionHandlers.ts`
- Debugging enabled with extensive console logging

**Database Migrations:**

- Schema changes should be made in `supabase/schema.sql`
- Use Supabase CLI for migrations in production

**TypeScript Configuration:**

- Path aliases: `@/*` maps to `src/*`
- External packages for server components listed in `next.config.ts`
