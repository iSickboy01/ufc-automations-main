// src/app/api/templates/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Define the type for variable input
type VariableInput = {
  key: string;
  name: string;
  type: string;
  defaultValue?: string | null;
  description?: string | null;
  required?: boolean;
};

// GET /api/templates - Get all templates
export async function GET(request: NextRequest) {
  const supabase = await createClient();

  const { data: templates, error } = await supabase.from("email_template")
    .select(`
      *,
      variables:template_variable(*),
      previewData:preview_data(*)
    `);

  if (error) {
    console.error("Error fetching templates:", error);
    return NextResponse.json(
      { error: "Failed to fetch templates" },
      { status: 500 }
    );
  }

  // Transform snake_case to camelCase for frontend compatibility
  const transformedTemplates = templates.map(template => ({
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
  }));

  return NextResponse.json(transformedTemplates);
}

// POST /api/templates - Create a new template
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  try {
    const body = await request.json();
    console.error("Request body:", body);
    const {
      name,
      description,
      defaultContent,
      variables,
      previewData,
      userId,
      folderId,
    } = body;

    // Validate required fields
    if (!name || !defaultContent) {
      return NextResponse.json(
        { error: "Name and defaultContent are required" },
        { status: 400 }
      );
    }

    // Step 1: Create the template
    const templateInsertData = {
      name,
      description,
      default_content: defaultContent, // Fixed: snake_case
      user_id: userId, // Fixed: snake_case
      folderer_id: folderId, // Fixed: matches your schema (folderer_id, not folder_id)
    };

    console.error("Inserting template with data:", templateInsertData);

    const { data: newTemplate, error: templateError } = await supabase
      .from("email_template")
      .insert([templateInsertData])
      .select()
      .single();

    if (templateError || !newTemplate) {
      console.error("Template creation error:", templateError);
      throw templateError || new Error("Template not created");
    }

    const templateId = newTemplate.id;

    // Step 2: Create variables
    if (variables && variables.length > 0) {
      const variableInserts = variables.map((v: VariableInput) => ({
        key: v.key,
        name: v.name,
        type: v.type,
        default_value: v.defaultValue ?? null, // Fixed: snake_case
        description: v.description ?? null,
        required: v.required ?? false,
        email_template_id: templateId,
      }));

      const { error: varError } = await supabase
        .from("template_variable")
        .insert(variableInserts);

      if (varError) throw varError;
    }

    // Step 3: Create preview data
    if (previewData) {
      const { error: previewError } = await supabase
        .from("preview_data")
        .insert([
          {
            name: "Default Preview",
            data: previewData,
            email_template_id: templateId,
          },
        ]);

      if (previewError) throw previewError;
    }

    // Step 4: Fetch and return full template with relations
    const { data: fullTemplate, error: fetchError } = await supabase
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

    if (fetchError) throw fetchError;

    // Transform snake_case to camelCase for frontend compatibility
    const transformedTemplate = {
      id: fullTemplate.id,
      name: fullTemplate.name,
      description: fullTemplate.description,
      defaultContent: fullTemplate.default_content, // Transform snake_case to camelCase
      createdAt: fullTemplate.created_at,
      updatedAt: fullTemplate.updated_at,
      userId: fullTemplate.user_id,
      isSystem: fullTemplate.is_system,
      foldererId: fullTemplate.folderer_id,
      variables: fullTemplate.variables || [],
      previewData: fullTemplate.previewData || []
    };

    return NextResponse.json(transformedTemplate, { status: 201 });
  } catch (error) {
    console.error("Error creating template:", error);
    return NextResponse.json(
      { error: `Failed to create template: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    );
  }
}
