"use server";
import { inngest } from "@/lib/inngest/client";
import { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { type Workflow } from "@/lib/supabase/types";

// Trigger form submission workflow
export const submitCorporateForm = async (formData: any, formType: string) => {
  // You could optionally store form submissions in your database here
  // const supabase = await createClient();
  // await supabase.from("form_submissions").insert({ form_data: formData, form_type: formType });

  // Trigger the automation workflow
  await inngest.send({
    name: "corporate-form.submitted",
    data: {
      formData,
      formType,
      submittedAt: new Date().toISOString(),
    },
  });
};

// Trigger when a corporate tag is added (if you use this trigger)
export const addCorporateTag = async (formId: string, tag: string) => {
  await inngest.send({
    name: "corporate-tag.added",
    data: {
      formId,
      tag,
      addedAt: new Date().toISOString(),
    },
  });
};

// Update workflow configuration 
export const updateWorkflow = async (workflow: Workflow) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workflows")
    .update({
      workflow: workflow.workflow as unknown as Json,
    })
    .eq("id", workflow.id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to update workflow: ${error.message}`);
  }

  return data;
};

// Enable/disable workflows 
export const toggleWorkflow = async (workflowId: string, enabled: boolean) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workflows")
    .update({
      enabled,
    })
    .eq("id", workflowId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to toggle workflow: ${error.message}`);
  }

  return data;
};

// Create a new workflow automation
export const createWorkflow = async (
  name: string,
  trigger: string,
  _workflowConfig: any, 
  description?: string
) => {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from("workflows")
    .insert({
      name,
      description,
      trigger,
      enabled: true,
      
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to create workflow: ${error.message}`);
  }

  return data;
};

// Delete a workflow automation 
export const deleteWorkflow = async (workflowId: string) => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("workflows")
    .delete()
    .eq("id", workflowId)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Failed to delete workflow: ${error.message}`);
  }

  return data;
};