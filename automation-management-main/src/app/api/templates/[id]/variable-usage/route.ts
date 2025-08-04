// src/app/api/templates/[id]/variable-usage/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/templates/:id/variable-usage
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

        const { data: variableUsage, error } = await supabase
            .from("template_variable_usage")
            .select(`
        *,
        universal_variable:universal_variable_id(*)
      `)
            .eq("email_template_id", templateId)
            .order("created_at", { ascending: true });

        if (error) {
            throw error;
        }

        // Convert snake_case to camelCase for frontend consistency
        const camelCaseVariableUsage = variableUsage.map(usage => ({
            id: usage.id,
            emailTemplateId: usage.email_template_id,
            universalVariableId: usage.universal_variable_id,
            required: usage.required,
            createdAt: usage.created_at,
            variable: {
                id: usage.universal_variable.id,
                key: usage.universal_variable.key,
                name: usage.universal_variable.name,
                type: usage.universal_variable.type,
                defaultValue: usage.universal_variable.default_value,
                description: usage.universal_variable.description,
                category: usage.universal_variable.category,
                isSystem: usage.universal_variable.is_system,
                createdAt: usage.universal_variable.created_at,
                updatedAt: usage.universal_variable.updated_at,
            }
        }));

        return NextResponse.json(camelCaseVariableUsage);
    } catch (error) {
        console.error("Error fetching template variable usage:", error);
        return NextResponse.json(
            { error: "Failed to fetch template variable usage" },
            { status: 500 }
        );
    }
}

// POST /api/templates/:id/variable-usage
export async function POST(request: NextRequest, context: any) {
    try {
        const { id: templateId } = await context.params;
        const body = await request.json();

        const { universalVariableId, required } = body;

        if (!universalVariableId) {
            return NextResponse.json(
                { error: "Universal variable ID is required" },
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

        // Check if universal variable exists
        const { data: universalVariable, error: variableError } = await supabase
            .from("universal_variable")
            .select("id")
            .eq("id", universalVariableId)
            .single();

        if (variableError || !universalVariable) {
            return NextResponse.json(
                { error: "Universal variable not found" },
                { status: 404 }
            );
        }

        // Check if usage already exists
        const { data: existingUsage, error: existingError } = await supabase
            .from("template_variable_usage")
            .select("id")
            .eq("email_template_id", templateId)
            .eq("universal_variable_id", universalVariableId)
            .maybeSingle();

        if (!existingError && existingUsage) {
            return NextResponse.json(
                { error: "This variable is already used in this template" },
                { status: 409 }
            );
        }

        // Create new usage
        const { data: newUsage, error: insertError } = await supabase
            .from("template_variable_usage")
            .insert({
                email_template_id: templateId,
                universal_variable_id: universalVariableId,
                required: required ?? false,
            })
            .select(`
        *,
        universal_variable:universal_variable_id(*)
      `)
            .single();

        if (insertError) {
            console.error("Database insert error:", insertError);
            throw insertError;
        }

        // Convert the response back to camelCase for frontend consistency
        const camelCaseUsage = {
            id: newUsage.id,
            emailTemplateId: newUsage.email_template_id,
            universalVariableId: newUsage.universal_variable_id,
            required: newUsage.required,
            createdAt: newUsage.created_at,
            variable: {
                id: newUsage.universal_variable.id,
                key: newUsage.universal_variable.key,
                name: newUsage.universal_variable.name,
                type: newUsage.universal_variable.type,
                defaultValue: newUsage.universal_variable.default_value,
                description: newUsage.universal_variable.description,
                category: newUsage.universal_variable.category,
                isSystem: newUsage.universal_variable.is_system,
                createdAt: newUsage.universal_variable.created_at,
                updatedAt: newUsage.universal_variable.updated_at,
            }
        };

        return NextResponse.json(camelCaseUsage, { status: 201 });
    } catch (error) {
        console.error("Error creating template variable usage:", error);
        return NextResponse.json(
            { error: "Failed to create template variable usage" },
            { status: 500 }
        );
    }
}