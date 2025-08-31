export const runtime = 'nodejs';
import { type EngineAction, type WorkflowAction } from "@inngest/workflow-kit";
import { createClient } from '@/lib/supabase/server';
import { actions } from "./workflowActions";
import { inngest } from "./client";
import { assembleEmailHtml, replaceTemplateVariables } from '@/lib/utils';

// Add SendGrid import and setup
import sgMail from '@sendgrid/mail';
sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

export const actionsWithHandlers: EngineAction<typeof inngest>[] = [
  {
    // Send Email Action
    ...actions[0],
    handler: async ({ event, step, workflowAction }) => {
      return await step.run("send-email", async () => {
        const supabase = await createClient();
        const templateId = workflowAction.inputs?.template;
        const to = workflowAction.inputs?.to;
        const subject = workflowAction.inputs?.subject || 'Notification';
        const eventData = event.data || {};

        console.log('[Send Email] templateId:', templateId);
        console.log('[Send Email] to:', to);
        console.log('[Send Email] subject:', subject);

        if (!templateId || !to) {
          console.error('[Send Email] Missing template ID or recipient email');
          throw new Error("Missing template ID or recipient email");
        }

        // Fetch template content
        const { data: template, error: templateError } = await supabase
          .from('email_template')
          .select('default_content, id')
          .eq('id', templateId)
          .single();
        console.log('[Send Email] Template fetch result:', template, templateError);
        if (templateError || !template) {
          console.error('[Send Email] Email template not found:', templateId, templateError);
          throw new Error('Email template not found');
        }

        // Fetch background settings - create default if not found
        let { data: background, error: bgError } = await supabase
          .from('email_template_background')
          .select('*')
          .eq('email_template_id', templateId)
          .single();
        
        console.log('[Send Email] Background fetch result:', background, bgError);
        
        if (bgError && bgError.code === 'PGRST116') {
          // Record not found, create default background
          console.log('[Send Email] Creating default background for template:', templateId);
          const { data: newBackground, error: createBgError } = await supabase
            .from('email_template_background')
            .insert({
              email_template_id: templateId,
              body_bg_color: '#D9D9D9',
              container_bg_color: '#FFFFFF',
              header_bg_color: '#2b8fbe',
              content_bg_color: '#FFFFFF',
              footer_bg_color: '#2b8fbe',
              max_width: '650px'
            })
            .select()
            .single();
          
          if (createBgError) {
            console.error('[Send Email] Failed to create background:', createBgError);
            throw new Error('Failed to create email template background');
          }
          background = newBackground;
        } else if (bgError || !background) {
          console.error('[Send Email] Email template background error:', templateId, bgError);
          throw new Error('Email template background not found');
        }

        // Fetch header/footer settings - create default if not found
        let { data: headerFooter, error: hfError } = await supabase
          .from('email_template_header_footer')
          .select('*')
          .eq('email_template_id', templateId)
          .single();
        
        console.log('[Send Email] Header/Footer fetch result:', headerFooter, hfError);
        
        if (hfError && hfError.code === 'PGRST116') {
          // Record not found, create default header/footer
          console.log('[Send Email] Creating default header/footer for template:', templateId);
          const { data: newHeaderFooter, error: createHfError } = await supabase
            .from('email_template_header_footer')
            .insert({
              email_template_id: templateId,
              settings: {}
            })
            .select()
            .single();
          
          if (createHfError) {
            console.error('[Send Email] Failed to create header/footer:', createHfError);
            throw new Error('Failed to create email template header/footer');
          }
          headerFooter = newHeaderFooter;
        } else if (hfError || !headerFooter) {
          console.error('[Send Email] Email template header/footer error:', templateId, hfError);
          throw new Error('Email template header/footer not found');
        }

        // Use the settings object from the header_footer row (JSONB column)
        const settings = headerFooter?.settings && typeof headerFooter.settings === 'object' ? headerFooter.settings : {};
        console.log('[Send Email] Raw headerFooter:', headerFooter);
        console.log('[Send Email] Extracted settings:', settings);
        console.log('[Send Email] Settings type:', typeof settings);
        console.log('[Send Email] Settings keys:', Object.keys(settings));

        // Assemble HTML
        const html = assembleEmailHtml({
          content: template.default_content,
          background: {
            bodyBgColor: background.body_bg_color,
            containerBgColor: background.container_bg_color,
            headerBgColor: background.header_bg_color,
            contentBgColor: background.content_bg_color,
            footerBgColor: background.footer_bg_color,
            maxWidth: background.max_width,
          },
          headerFooter: settings,
        });

        console.log('[Send Email] Assembled HTML length:', html.length);
        console.log('[Send Email] HTML preview (first 500 chars):', html.substring(0, 500));

        // Replace variables
        console.log('[Send Email] Event data for variables:', eventData);
        console.log('[Send Email] Event data type:', typeof eventData);
        console.log('[Send Email] Event data keys:', Object.keys(eventData));
        console.log('[Send Email] Event data stringified:', JSON.stringify(eventData, null, 2));

        const personalizedHtml = replaceTemplateVariables(html, eventData);
        console.log('[Send Email] Personalized HTML length:', personalizedHtml.length);
        console.log('[Send Email] Personalized HTML preview (first 800 chars):', personalizedHtml.substring(0, 800));

        // Send email with SendGrid
        const msg = {
          to, // recipient email
          from: 'noreply@ufcgym.com', // verified sender
          subject,
          html: personalizedHtml,
        };
        const sendResult = await sgMail.send(msg);
        console.log('[SendGrid] sendResult:', sendResult);

        return {
          success: true,
          message: 'Email sent via SendGrid',
          sendResult,
        };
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

  {
    // Wait/Delay Action
    ...actions[5],
    handler: async ({ event, step, workflowAction }) => {
      return await step.run("wait-delay", async () => {
        const inputs = workflowAction.inputs || {};
        const duration = inputs.duration || 1;
        const unit = inputs.unit || 'minutes';

        if (duration <= 0) {
          throw new Error("Duration must be greater than 0");
        }

        // Convert to milliseconds based on unit
        let milliseconds: number;
        switch (unit) {
          case 'seconds':
            milliseconds = duration * 1000;
            break;
          case 'minutes':
            milliseconds = duration * 60 * 1000;
            break;
          case 'hours':
            milliseconds = duration * 60 * 60 * 1000;
            break;
          case 'days':
            milliseconds = duration * 24 * 60 * 60 * 1000;
            break;
          default:
            throw new Error(`Invalid time unit: ${unit}`);
        }

        console.log(`Waiting for ${duration} ${unit} (${milliseconds}ms)`);

        // Use Inngest's sleep function for the delay
        await step.sleep("wait-delay", milliseconds);

        console.log("Wait completed successfully");

        return {
          success: true,
          message: `Successfully waited for ${duration} ${unit}`,
          duration,
          unit,
          milliseconds
        };
      });
    },
  },
];