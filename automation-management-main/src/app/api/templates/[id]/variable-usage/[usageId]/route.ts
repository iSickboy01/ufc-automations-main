// src/app/api/templates/[id]/variable-usage/[usageId]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// DELETE /api/templates/:id/variable-usage/:usageId
export async function DELETE(request: NextRequest, context: any) {
    try {
        const { id: templateId, usageId } = await context.params;

        if (!templateId || !usageId) {
            return NextResponse.json(
                { error: "Template ID and usage ID are required" },
                { status: 400 }
            );
        }

        const supabase = await createClient();

        // Check if usage exists and belongs to the template
        const { data: usage, error: fetchError } = await supabase
            .from("template_variable_usage")
            .select("id")
            .eq("id", usageId)
            .eq("email_template_id", templateId)
            .single();

        if (fetchError) {
            if (fetchError.code === 'PGRST116') {
                return NextResponse.json(
                    { error: "Variable usage not found" },
                    { status: 404 }
                );
            }
            throw fetchError;
        }

        // Delete the usage
        const { error: deleteError } = await supabase
            .from("template_variable_usage")
            .delete()
            .eq("id", usageId);

        if (deleteError) {
            throw deleteError;
        }

        return NextResponse.json({ message: "Variable usage deleted successfully" });
    } catch (error) {
        console.error("Error deleting template variable usage:", error);
        return NextResponse.json(
            { error: "Failed to delete template variable usage" },
            { status: 500 }
        );
    }
}