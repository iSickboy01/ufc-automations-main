import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Helper to map DB row to camelCase for frontend
function toCamelCaseBackground(bg: any) {
  return {
    bodyBgColor: bg.body_bg_color,
    containerBgColor: bg.container_bg_color,
    headerBgColor: bg.header_bg_color,
    contentBgColor: bg.content_bg_color,
    footerBgColor: bg.footer_bg_color,
    maxWidth: bg.max_width,
  };
}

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

    // Fetch background settings - FIXED: use email_template_id
    const { data: background, error: bgError } = await supabase
      .from("email_template_background")
      .select("*")
      .eq("email_template_id", templateId) // Changed from emailTemplateId
      .single();

    if (bgError || !background) {
      return NextResponse.json(
        { error: "Background settings not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(toCamelCaseBackground(background));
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

    // Use snake_case for DB columns!
    const updateData = {
      body_bg_color: bodyBgColor,
      container_bg_color: containerBgColor,
      header_bg_color: headerBgColor,
      content_bg_color: contentBgColor,
      footer_bg_color: footerBgColor,
      max_width: maxWidth,
    };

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

    // Check if background settings exist - FIXED: use email_template_id
    const { data: existing, error: checkError } = await supabase
      .from("email_template_background")
      .select("*")
      .eq("email_template_id", templateId) // Changed from emailTemplateId
      .single();

    let response;

    if (existing) {
      // Update
      const { data, error } = await supabase
        .from("email_template_background")
        .update(updateData)
        .eq("email_template_id", templateId)
        .select()
        .single();

      if (error) throw error;
      response = toCamelCaseBackground(data);
    } else {
      // Create
      const { data, error } = await supabase
        .from("email_template_background")
        .insert([
          {
            email_template_id: templateId,
            ...updateData,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      response = toCamelCaseBackground(data);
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
