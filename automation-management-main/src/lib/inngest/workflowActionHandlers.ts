import { type EngineAction, type WorkflowAction } from "@inngest/workflow-kit";
import { createClient } from '@/lib/supabase/server';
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

  {
    // Call Webhook Action
    ...actions[2],
    handler: async ({ event, step, workflowAction }) => {
      await step.run("call-webhook", async () => {
        // Simulate webhook call logic
        // In a real implementation, you would make an HTTP request to the webhook URL
        
        console.log("Webhook successfully called");
        
        // You could access form data from event.data if needed
        // console.log("Form data:", event.data);
        
        return { success: true, message: "Webhook called successfully" };
      });
    },
  },
  
  {
    // Update Lead Fields Action (REPLACED update_database)
    ...actions[3],
    handler: async ({ event, step, workflowAction }) => {
      return await step.run("update-lead-fields", async () => {
        const supabase = await createClient();
        
        const inputs = workflowAction.inputs || {};
        const leadId = inputs.leadId;
        const fields = inputs.fields;
        
        if (!leadId || !fields || !Array.isArray(fields) || fields.length === 0) {
          throw new Error("leadId and fields array are required");
        }

        // Build the update object from the fields array
        const updateData: Record<string, any> = {};
        
        for (const field of fields) {
          if (field.column && field.value !== undefined) {
            updateData[field.column] = field.value;
          }
        }

        if (Object.keys(updateData).length === 0) {
          throw new Error("No valid fields to update");
        }

        // Add updated_at timestamp
        updateData.updated_at = new Date().toISOString();

        const { data, error } = await supabase
          .from('leads')
          .update(updateData)
          .eq('id', leadId)
          .select();

        if (error) {
          console.error("Database update error:", error);
          throw new Error(`Failed to update lead: ${error.message}`);
        }

        console.log("Lead fields successfully updated:", {
          leadId,
          updatedFields: Object.keys(updateData),
          data
        });
        
        return { 
          success: true, 
          message: "Lead fields updated successfully",
          leadId,
          updatedFields: Object.keys(updateData),
          data: data?.[0] || null
        };
      });
    },
  },

  {
    // Generate Random Number Action
    ...actions[4],
    handler: async ({ event, step, workflowAction }) => {
      return await step.run("generate-random-number", async () => {
        const inputs = workflowAction.inputs || {};
        const min = inputs.min || 1;
        const max = inputs.max || 100;
        const prefix = inputs.prefix || "";
        
        if (min >= max) {
          throw new Error("Minimum value must be less than maximum value");
        }

        const randomNumber = Math.floor(Math.random() * (max - min + 1)) + min;
        const result = prefix ? `${prefix}${randomNumber}` : randomNumber.toString();

        console.log("Random number generated:", {
          min,
          max,
          prefix,
          generated: randomNumber,
          result
        });

        return {
          success: true,
          message: "Random number generated successfully",
          randomNumber,
          result,
          min,
          max,
          prefix
        };
      });
    },
  },
];