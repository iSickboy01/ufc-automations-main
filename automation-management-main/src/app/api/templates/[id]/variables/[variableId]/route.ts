// src/app/api/templates/[id]/variables/[variableId]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/templates/:id/variables/:variableId
export async function GET(request: NextRequest, context: any) {
  try {
    const { id: templateId, variableId } = await context.params;
    const supabase = await createClient();

    const { data: variable, error } = await supabase
      .from("template_variable")
      .select("*")
      .eq("id", variableId)
      .eq("email_template_id", templateId)
      .single();

    if (error || !variable) {
      return NextResponse.json(
        { error: "Variable not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(variable);
  } catch (error) {
    console.error("Error fetching variable:", error);
    return NextResponse.json(
      { error: "Failed to fetch variable" },
      { status: 500 }
    );
  }
}

// PUT /api/templates/:id/variables/:variableId
export async function PUT(request: NextRequest, context: any) {
  try {
    const { id: templateId, variableId } = await context.params;
    const supabase = await createClient();
    const body = await request.json();

    const { key, name, type, defaultValue, description, required } = body;

    // Check if variable exists
    const { data: existingVariable, error: findError } = await supabase
      .from("template_variable")
      .select("*")
      .eq("id", variableId)
      .eq("email_template_id", templateId)
      .single();

    if (findError || !existingVariable) {
      return NextResponse.json(
        { error: "Variable not found" },
        { status: 404 }
      );
    }

    // If key is changing, check for duplicate
    if (key && key !== existingVariable.key) {
      const { data: duplicateKey, error: dupError } = await supabase
        .from("template_variable")
        .select("id")
        .eq("email_template_id", templateId)
        .eq("key", key)
        .neq("id", variableId)
        .maybeSingle();

      if (dupError === null && duplicateKey) {
        return NextResponse.json(
          { error: "A variable with this key already exists" },
          { status: 409 }
        );
      }
    }

    const { data: updated, error: updateError } = await supabase
      .from("template_variable")
      .update({
        key: key ?? existingVariable.key,
        name: name ?? existingVariable.name,
        type: type ?? existingVariable.type,
        defaultValue:
          defaultValue !== undefined
            ? defaultValue
            : existingVariable.defaultValue,
        description:
          description !== undefined
            ? description
            : existingVariable.description,
        required: required !== undefined ? required : existingVariable.required,
      })
      .eq("id", variableId)
      .select()
      .single();

    if (updateError) {
      throw updateError;
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating variable:", error);
    return NextResponse.json(
      { error: "Failed to update variable" },
      { status: 500 }
    );
  }
}

// DELETE /api/templates/:id/variables/:variableId
export async function DELETE(request: NextRequest, context: any) {
  try {
    const { id: templateId, variableId } = await context.params;
    const supabase = await createClient();

    // Check if variable exists
    const { data: variable, error: fetchError } = await supabase
      .from("template_variable")
      .select("id")
      .eq("id", variableId)
      .eq("email_template_id", templateId)
      .single();

    if (fetchError || !variable) {
      return NextResponse.json(
        { error: "Variable not found" },
        { status: 404 }
      );
    }

    const { error: deleteError } = await supabase
      .from("template_variable")
      .delete()
      .eq("id", variableId);

    if (deleteError) {
      throw deleteError;
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting variable:", error);
    return NextResponse.json(
      { error: "Failed to delete variable" },
      { status: 500 }
    );
  }
}
