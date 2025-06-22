import { type EngineAction, type WorkflowAction } from "@inngest/workflow-kit";

import { actions } from "./workflowActions";
import { inngest } from "./client";

export const actionsWithHandlers: EngineAction<typeof inngest>[] = [
  {
    // Send Email Action
    ...actions[0],
    handler: async ({ event, step, workflowAction }) => {
      await step.run("send-email", async () => {
        // Simulate email sending logic
        // In a real implementation, you would integrate with an email service
        // like SendGrid, AWS SES, Nodemailer, etc.
        
        console.log("Email successfully sent");
        
        // You could access form data from event.data if needed
        // console.log("Form data:", event.data);
        
        return { success: true, message: "Email sent successfully" };
      });
    },
  },
  {
    // Send SMS Action
    ...actions[1], 
    handler: async ({ event, step, workflowAction }) => {
      await step.run("send-sms", async () => {
        // Simulate SMS sending logic
        // In a real implementation, you would integrate with an SMS service
        // like Twilio, AWS SNS, etc.
        
        console.log("SMS successfully sent");
        
        // You could access form data from event.data if needed
        // console.log("Form data:", event.data);
        
        return { success: true, message: "SMS sent successfully" };
      });
    },
  },
];