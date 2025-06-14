import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/templates/:id/background - Get background settings
export async function GET(request: NextRequest, context: any) {
  const supabase = await createClient();
  const { id: templateId } = await context.params;

  try {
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

    // Fetch background settings
    const { data: background, error: bgError } = await supabase
      .from("email_template_background")
      .select("*")
      .eq("emailTemplateId", templateId)
      .single();

    if (bgError || !background) {
      return NextResponse.json(
        { error: "Background settings not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(background);
  } catch (error) {
    console.error("Error fetching background settings:", error);
    return NextResponse.json(
      { error: "Failed to fetch background settings" },
      { status: 500 }
    );
  }
}

// PUT /api/templates/:id/background - Update or create background settings
export async function PUT(request: NextRequest, context: any) {
  const supabase = await createClient();
  const { id: templateId } = await context.params;

  try {
    const body = await request.json();
    const {
      bodyBgColor = "#D9D9D9",
      containerBgColor = "#FFFFFF",
      headerBgColor = "#2b8fbe",
      contentBgColor = "#FFFFFF",
      footerBgColor = "#2b8fbe",
      maxWidth = "650px",
    } = body;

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

    // Check if background settings exist
    const { data: existing, error: checkError } = await supabase
      .from("email_template_background")
      .select("*")
      .eq("emailTemplateId", templateId)
      .single();

    let response;

    if (existing) {
      // Update
      const { data, error } = await supabase
        .from("email_template_background")
        .update({
          bodyBgColor,
          containerBgColor,
          headerBgColor,
          contentBgColor,
          footerBgColor,
          maxWidth,
        })
        .eq("emailTemplateId", templateId)
        .select()
        .single();

      if (error) throw error;
      response = data;
    } else {
      // Create
      const { data, error } = await supabase
        .from("email_template_background")
        .insert([
          {
            emailTemplateId: templateId,
            bodyBgColor,
            containerBgColor,
            headerBgColor,
            contentBgColor,
            footerBgColor,
            maxWidth,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      response = data;
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error updating background settings:", error);
    return NextResponse.json(
      { error: "Failed to update background settings" },
      { status: 500 }
    );
  }
}
