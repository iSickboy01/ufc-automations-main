// src/app/api/templates/[id]/variables/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/templates/:id/variables
export async function GET(request: NextRequest, context: any) {
  try {
    const { id: templateId } = await context.params;

    if (!templateId) {
      return NextResponse.json(
        { error: "Template ID is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data: variables, error } = await supabase
      .from("template_variable")
      .select("*")
      .eq("email_template_id", templateId)
      .order("key", { ascending: true });

    if (error) {
      throw error;
    }

    return NextResponse.json(variables);
  } catch (error) {
    console.error("Error fetching variables:", error);
    return NextResponse.json(
      { error: "Failed to fetch variables" },
      { status: 500 }
    );
  }
}

// POST /api/templates/:id/variables
export async function POST(request: NextRequest, context: any) {
  try {
    const { id: templateId } = await context.params;
    const body = await request.json();
    const { key, name, type, defaultValue, description, required } = body;

    if (!key || !name) {
      return NextResponse.json(
        { error: "Key and name are required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Check if template exists
    const { data: template, error: templateError } = await supabase
      .from("email_template")
      .select("id")
      .eq("id", templateId)
      .single();

    if (templateError || !template) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 }
      );
    }

    // Check if key already exists
    const { data: existingVariable, error: existingError } = await supabase
      .from("template_variable")
      .select("id")
      .eq("email_template_id", templateId)
      .eq("key", key)
      .maybeSingle();

    if (!existingError && existingVariable) {
      return NextResponse.json(
        { error: "A variable with this key already exists" },
        { status: 409 }
      );
    }

    // Create new variable
    const { data: newVariable, error: insertError } = await supabase
      .from("template_variable")
      .insert({
        key,
        name,
        type: type || "TEXT",
        defaultValue: defaultValue ?? null,
        description: description ?? null,
        required: required ?? false,
        email_template_id: templateId,
      })
      .select()
      .single();

    if (insertError) {
      throw insertError;
    }

    return NextResponse.json(newVariable, { status: 201 });
  } catch (error) {
    console.error("Error creating variable:", error);
    return NextResponse.json(
      { error: "Failed to create variable" },
      { status: 500 }
    );
  }
}
