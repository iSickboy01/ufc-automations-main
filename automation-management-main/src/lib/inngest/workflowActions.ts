import { type PublicEngineAction } from "@inngest/workflow-kit";

// Actions
//     - Send Email
//     - Send SMS

export const actions: PublicEngineAction[] = [
  {
    kind: "send_email",
    name: "Send an Email",
    description: "Send Email from template",
  },
  {
    kind: "send_sms",
    name: "Send an SMS",
    description: "Send SMS from template",
  },
  {
    kind: "call_webhook",
    name: "Call a Webhook",
    description: "Call a webhook with JSON payload",
  },
  {
    kind: "update_database",
    name: "Update Database",
    description: "Update a record in the database",
  },
];
