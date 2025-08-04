// src/app/api/universal-variables/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/universal-variables/:id
export async function GET(request: NextRequest, context: any) {
    try {
        const { id } = await context.params;

        if (!id) {
            return NextResponse.json(
                { error: "Variable ID is required" },
                { status: 400 }
            );
        }

        const supabase = await createClient();

        const { data: variable, error } = await supabase
            .from("universal_variable")
            .select("*")
            .eq("id", id)
            .single();

        if (error) {
            if (error.code === 'PGRST116') {
                return NextResponse.json(
                    { error: "Variable not found" },
                    { status: 404 }
                );
            }
            throw error;
        }

        // Convert snake_case to camelCase for frontend consistency
        const camelCaseVariable = {
            id: variable.id,
            key: variable.key,
            name: variable.name,
            type: variable.type,
            defaultValue: variable.default_value,
            description: variable.description,
            category: variable.category,
            isSystem: variable.is_system,
            createdAt: variable.created_at,
            updatedAt: variable.updated_at,
        };

        return NextResponse.json(camelCaseVariable);
    } catch (error) {
        console.error("Error fetching universal variable:", error);
        return NextResponse.json(
            { error: "Failed to fetch universal variable" },
            { status: 500 }
        );
    }
}

// PUT /api/universal-variables/:id
export async function PUT(request: NextRequest, context: any) {
    try {
        const { id } = await context.params;
        const body = await request.json();

        if (!id) {
            return NextResponse.json(
                { error: "Variable ID is required" },
                { status: 400 }
            );
        }

        const { key, name, type, defaultValue, description, category } = body;

        if (!key || !name || !category) {
            return NextResponse.json(
                { error: "Key, name, and category are required" },
                { status: 400 }
            );
        }

        if (!['standard', 'custom'].includes(category)) {
            return NextResponse.json(
                { error: "Category must be either 'standard' or 'custom'" },
                { status: 400 }
            );
        }

        const supabase = await createClient();

        // Check if key already exists for a different variable
        const { data: existingVariable, error: existingError } = await supabase
            .from("universal_variable")
            .select("id")
            .eq("key", key)
            .neq("id", id)
            .maybeSingle();

        if (!existingError && existingVariable) {
            return NextResponse.json(
                { error: "A variable with this key already exists" },
                { status: 409 }
            );
        }

        // Update variable with snake_case field names for database
        const { data: updatedVariable, error: updateError } = await supabase
            .from("universal_variable")
            .update({
                key,
                name,
                type: type || "TEXT",
                default_value: defaultValue ?? null,
                description: description ?? null,
                category,
                updated_at: new Date().toISOString(),
            })
            .eq("id", id)
            .select()
            .single();

        if (updateError) {
            if (updateError.code === 'PGRST116') {
                return NextResponse.json(
                    { error: "Variable not found" },
                    { status: 404 }
                );
            }
            throw updateError;
        }

        // Convert the response back to camelCase for frontend consistency
        const camelCaseVariable = {
            id: updatedVariable.id,
            key: updatedVariable.key,
            name: updatedVariable.name,
            type: updatedVariable.type,
            defaultValue: updatedVariable.default_value,
            description: updatedVariable.description,
            category: updatedVariable.category,
            isSystem: updatedVariable.is_system,
            createdAt: updatedVariable.created_at,
            updatedAt: updatedVariable.updated_at,
        };

        return NextResponse.json(camelCaseVariable);
    } catch (error) {
        console.error("Error updating universal variable:", error);
        return NextResponse.json(
            { error: "Failed to update universal variable" },
            { status: 500 }
        );
    }
}

// DELETE /api/universal-variables/:id
export async function DELETE(request: NextRequest, context: any) {
    try {
        const { id } = await context.params;

        if (!id) {
            return NextResponse.json(
                { error: "Variable ID is required" },
                { status: 400 }
            );
        }

        const supabase = await createClient();

        // Check if variable is system variable (should not be deleted)
        const { data: variable, error: fetchError } = await supabase
            .from("universal_variable")
            .select("is_system")
            .eq("id", id)
            .single();

        if (fetchError) {
            if (fetchError.code === 'PGRST116') {
                return NextResponse.json(
                    { error: "Variable not found" },
                    { status: 404 }
                );
            }
            throw fetchError;
        }

        if (variable.is_system) {
            return NextResponse.json(
                { error: "System variables cannot be deleted" },
                { status: 403 }
            );
        }

        // Delete the variable
        const { error: deleteError } = await supabase
            .from("universal_variable")
            .delete()
            .eq("id", id);

        if (deleteError) {
            throw deleteError;
        }

        return NextResponse.json({ message: "Variable deleted successfully" });
    } catch (error) {
        console.error("Error deleting universal variable:", error);
        return NextResponse.json(
            { error: "Failed to delete universal variable" },
            { status: 500 }
        );
    }
}