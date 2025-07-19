// src/app/api/templates/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/templates/:id - Get template by ID
export async function GET(request: NextRequest, context: any) {
  const supabase = await createClient();
  const { id: templateId } = await context.params;

  const { data: template, error } = await supabase
    .from("email_template")
    .select(
      `
      *,
      variables:template_variable(*),
      previewData:preview_data(*)
    `
    )
    .eq("id", templateId)
    .single();

  if (error || !template) {
    return NextResponse.json({ error: "Template not found" }, { status: 404 });
  }

  // Transform snake_case to camelCase for frontend compatibility
  const transformedTemplate = {
    id: template.id,
    name: template.name,
    description: template.description,
    defaultContent: template.default_content, // Transform snake_case to camelCase
    createdAt: template.created_at,
    updatedAt: template.updated_at,
    userId: template.user_id,
    isSystem: template.is_system,
    foldererId: template.folderer_id,
    variables: template.variables || [],
    previewData: template.previewData || []
  };

  return NextResponse.json(transformedTemplate);
}

// PUT /api/templates/:id - Update template
export async function PUT(request: NextRequest, context: any) {
  const supabase = await createClient();
  const { id: templateId } = await context.params;

  try {
    const body = await request.json();
    const {
      name,
      description,
      defaultContent,
      variables,
      replaceAllVariables,
    } = body;

    // Check if template exists
    const { data: existingTemplate, error: fetchError } = await supabase
      .from("email_template")
      .select("id, is_system")
      .eq("id", templateId)
      .single();

    if (fetchError || !existingTemplate) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 }
      );
    }

    // Update template data
    const { data: updatedTemplate, error: updateError } = await supabase
      .from("email_template")
      .update({
        name,
        description,
        default_content: defaultContent,
      })
      .eq("id", templateId)
      .select(
        `
        *,
        variables:template_variable(*),
        previewData:preview_data(*)
      `
      )
      .single();

    if (updateError) throw updateError;

    // Replace variables if requested
    if (replaceAllVariables && Array.isArray(variables)) {
      // Delete existing variables
      const { error: deleteError } = await supabase
        .from("template_variable")
        .delete()
        .eq("email_template_id", templateId);

      if (deleteError) throw deleteError;

      // Insert new variables
      const inserts = variables.map((v: any) => ({
        key: v.key,
        name: v.name,
        type: v.type || "TEXT",
        default_value: v.defaultValue ?? null,
        description: v.description ?? null,
        required: v.required ?? false,
        email_template_id: templateId,
      }));

      const { error: insertError } = await supabase
        .from("template_variable")
        .insert(inserts);

      if (insertError) throw insertError;
    }

    // Fetch updated template
    const { data: refreshedTemplate, error: refetchError } = await supabase
      .from("email_template")
      .select(
        `
        *,
        variables:template_variable(*),
        previewData:preview_data(*)
      `
      )
      .eq("id", templateId)
      .single();

    if (refetchError) throw refetchError;

    // Transform snake_case to camelCase for frontend compatibility
    const transformedTemplate = {
      id: refreshedTemplate.id,
      name: refreshedTemplate.name,
      description: refreshedTemplate.description,
      defaultContent: refreshedTemplate.default_content, // Transform snake_case to camelCase
      createdAt: refreshedTemplate.created_at,
      updatedAt: refreshedTemplate.updated_at,
      userId: refreshedTemplate.user_id,
      isSystem: refreshedTemplate.is_system,
      foldererId: refreshedTemplate.folderer_id,
      variables: refreshedTemplate.variables || [],
      previewData: refreshedTemplate.previewData || []
    };

    return NextResponse.json(transformedTemplate);
  } catch (error) {
    console.error("Error updating template:", error);
    return NextResponse.json(
      { error: "Failed to update template" },
      { status: 500 }
    );
  }
}

// DELETE /api/templates/:id - Delete template
export async function DELETE(request: NextRequest, context: any) {
  const supabase = await createClient();
  const { id: templateId } = await context.params;

  try {
    // Check if template exists
    const { data: template, error: fetchError } = await supabase
      .from("email_template")
      .select("id, is_system")
      .eq("id", templateId)
      .single();

    if (fetchError || !template) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 }
      );
    }

    // Prevent deletion of system templates
    if (template.is_system) {
      return NextResponse.json(
        { error: "Cannot delete system templates" },
        { status: 403 }
      );
    }

    // Delete the template
    const { error: deleteError } = await supabase
      .from("email_template")
      .delete()
      .eq("id", templateId);

    if (deleteError) throw deleteError;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting template:", error);
    return NextResponse.json(
      { error: "Failed to delete template" },
      { status: 500 }
    );
  }
}
