# UFC corporate Automations

A powerful automation platform that allows users to create custom workflows, email templates, SMS templates, and submit hardcoded forms. Built with modern web technologies and designed for flexibility and ease of use.

## Features

- **Custom Automations**: Create and manage automated workflows using Inngest workflow kit
- **Email Templates**: Design rich email templates with TipTap editor
- **SMS Templates**: Create and manage SMS message templates
- **Form Management**: Handle hardcoded form submissions
- **User Dashboard**: Intuitive interface with organized sidebar navigation
- **Template Organization**: Organize email templates with folders and variables

## Tech Stack

- **Workflow Engine**: Inngest workflow kit
- **Database**: Supabase
- **Email Editor**: TipTap
- **Frontend**: Nextjs
- **Backend**: Nextjs

## Getting Started

### Installation

1. Clone the repository:

```bash
git clone https://github.com/iSickboy01/ufc-automations-main.git
cd automation-management-main
```

2. Install dependencies:

```bash
npm install 
or 
pnpm install
```

3. Set up your Supabase database:
   - Create a new Supabase account
   - Create a new Supabase supabase organization
   - Create a new Supabase project
   - Run the schema setup:

   ```bash
   # In your Supabase SQL editor, run:
   supabase/schema.sql
   ```

4. Configure environment variables:
Create a .env.local file in the project root

```bash
cp .env.example .env.local
```

Update the `.env.local` file with your Supabase credentials and Sendgrid credentials.

5. Start the development server:

```bash
npm run dev
or
pnpm run dev
```
6. Start the inngest server locally - check https://www.inngest.com/docs/getting-started/nextjs-quick-start for more info

(i) -  Install inngest

```bash
npm install inngest
or
pnpm add inngest
```

(ii) -  Start inngest server locally

```bash
npx inngest-cli@latest dev
or
pnpm dlx inngest-cli@latest dev
```
7. Set up ngrok.
-Create an ngrok account
-Download and install the ngrok app
-Follow the instructions on the installation page to authenticate ngrok credentials
and point the localhost to the given url.

## Usage

### Dashboard Navigation

The main dashboard includes a sidebar with the following sections:

- **Forms**: Manage and submit hardcoded forms
- **Automations**: Create and configure automated workflows
- **Email Templates**: Design email templates using the TipTap editor
- **SMS Templates**: Create and manage SMS message templates

## Development

This project is actively being developed. The README will be updated as new features and components are added.

### Current Status

- ✅ Homepage with dashboard navigation
- ✅ Dashboard with sidebar navigation
- ✅ Email template management with TipTap editor
  ✅ Email template management with TipTap editor backend
- ✅ Supabase integration for data storage
- ✅ Database schema and seeding setup
- ✅ Form management 
- 🚫 SMS templates (in progress)
- ✅ Automation workflows 

---

_This README is actively maintained and will be updated as the project evolves._
