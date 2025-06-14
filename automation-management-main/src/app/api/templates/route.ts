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

  return NextResponse.json(templates);
}

// POST /api/templates - Create a new template
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  try {
    const body = await request.json();
    const {
      name,
      description,
      defaultContent,
      variables,
      previewData,
      userId,
      folderId,
    } = body;

    // Step 1: Create the template
    const { data: newTemplate, error: templateError } = await supabase
      .from("email_template")
      .insert([
        {
          name,
          description,
          default_content: defaultContent, // Fixed: snake_case
          user_id: userId, // Fixed: snake_case
          folderer_id: folderId, // Fixed: matches your schema (folderer_id, not folder_id)
        },
      ])
      .select()
      .single();

    if (templateError || !newTemplate) {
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

    return NextResponse.json(fullTemplate, { status: 201 });
  } catch (error) {
    console.error("Error creating template:", error);
    return NextResponse.json(
      { error: "Failed to create template" },
      { status: 500 }
    );
  }
}
