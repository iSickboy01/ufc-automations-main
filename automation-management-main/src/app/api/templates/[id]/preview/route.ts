// src/app/api/templates/[id]/preview/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/templates/:id/preview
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

    const { data: previewData, error } = await supabase
      .from("preview_data")
      .select("*")
      .eq("email_template_id", templateId)
      .order("updated_at", { ascending: false }) // assumes snake_case column
      .limit(1)
      .single();

    if (error || !previewData) {
      return NextResponse.json(
        { error: "Preview data not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(previewData);
  } catch (error) {
    console.error("Error fetching preview data:", error);
    return NextResponse.json(
      { error: "Failed to fetch preview data" },
      { status: 500 }
    );
  }
}

// PUT /api/templates/:id/preview
export async function PUT(request: NextRequest, context: any) {
  try {
    const { id: templateId } = await context.params;

    if (!templateId) {
      return NextResponse.json(
        { error: "Template ID is required" },
        { status: 400 }
      );
    }

    const { name, data } = await request.json();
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

    // Check for existing preview data
    const { data: existing, error: existingError } = await supabase
      .from("preview_data")
      .select("id, name, data")
      .eq("email_template_id", templateId)
      .limit(1)
      .single();

    let previewData;

    if (existing) {
      // Update existing preview
      const { data: updated, error: updateError } = await supabase
        .from("preview_data")
        .update({
          name: name ?? existing.name,
          data: data ?? existing.data,
        })
        .eq("id", existing.id)
        .select()
        .single();

      if (updateError) throw updateError;
      previewData = updated;
    } else {
      // Insert new preview
      const { data: inserted, error: insertError } = await supabase
        .from("preview_data")
        .insert({
          name: name || "Default Preview",
          data: data || {},
          email_template_id: templateId,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      previewData = inserted;
    }

    return NextResponse.json(previewData);
  } catch (error) {
    console.error("Error updating preview data:", error);
    return NextResponse.json(
      { error: "Failed to update preview data" },
      { status: 500 }
    );
  }
}
