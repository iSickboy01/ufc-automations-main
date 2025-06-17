// src/app/api/templates/[id]/header-footer/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest, context: any) {
  try {
    const supabase = await createClient();
    const { id: templateId } = await context.params;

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

    // Get header/footer settings
    const { data: headerFooter, error: hfError } = await supabase
      .from("email_template_header_footer")
      .select("settings")
      .eq("email_template_id", templateId) // <-- FIXED
      .single();

    if (hfError || !headerFooter) {
      return NextResponse.json(
        { error: "Header/footer settings not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(headerFooter.settings);
  } catch (error) {
    console.error("Error fetching header/footer settings:", error);
    return NextResponse.json(
      { error: "Failed to fetch header/footer settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, context: any) {
  try {
    const supabase = await createClient();
    const { id: templateId } = await context.params;
    const settings = await request.json();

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

    // Check if settings already exist
    const { data: existing, error: existingError } = await supabase
      .from("email_template_header_footer")
      .select("id")
      .eq("email_template_id", templateId) // <-- FIXED
      .single();

    if (existing) {
      // Update existing settings
      const { error: updateError } = await supabase
        .from("email_template_header_footer")
        .update({ settings })
        .eq("id", existing.id);

      if (updateError) {
        throw updateError;
      }
    } else {
      // Insert new settings
      const { error: insertError } = await supabase
        .from("email_template_header_footer")
        .insert({
          email_template_id: templateId, // <-- FIXED
          settings,
        });

      if (insertError) {
        throw insertError;
      }
    }

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Error updating header/footer settings:", error);
    return NextResponse.json(
      { error: "Failed to update header/footer settings" },
      { status: 500 }
    );
  }
}
