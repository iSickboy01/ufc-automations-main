// src/app/api/universal-variables/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// GET /api/universal-variables
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const category = searchParams.get('category');

        const supabase = await createClient();

        let query = supabase
            .from("universal_variable")
            .select("*")
            .order("key", { ascending: true });

        if (category) {
            query = query.eq("category", category);
        }

        const { data: variables, error } = await query;

        if (error) {
            throw error;
        }

        // Convert snake_case to camelCase for frontend consistency
        const camelCaseVariables = variables.map(variable => ({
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
        }));

        return NextResponse.json(camelCaseVariables);
    } catch (error) {
        console.error("Error fetching universal variables:", error);
        return NextResponse.json(
            { error: "Failed to fetch universal variables" },
            { status: 500 }
        );
    }
}

// POST /api/universal-variables
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        // Extract fields from the request body (camelCase from frontend)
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

        // Check if key already exists
        const { data: existingVariable, error: existingError } = await supabase
            .from("universal_variable")
            .select("id")
            .eq("key", key)
            .maybeSingle();

        if (!existingError && existingVariable) {
            return NextResponse.json(
                { error: "A variable with this key already exists" },
                { status: 409 }
            );
        }

        // Create new variable with snake_case field names for database
        const { data: newVariable, error: insertError } = await supabase
            .from("universal_variable")
            .insert({
                key,
                name,
                type: type || "TEXT",
                default_value: defaultValue ?? null,
                description: description ?? null,
                category,
                is_system: false,
            })
            .select()
            .single();

        if (insertError) {
            console.error("Database insert error:", insertError);
            throw insertError;
        }

        // Convert the response back to camelCase for frontend consistency
        const camelCaseVariable = {
            id: newVariable.id,
            key: newVariable.key,
            name: newVariable.name,
            type: newVariable.type,
            defaultValue: newVariable.default_value,
            description: newVariable.description,
            category: newVariable.category,
            isSystem: newVariable.is_system,
            createdAt: newVariable.created_at,
            updatedAt: newVariable.updated_at,
        };

        return NextResponse.json(camelCaseVariable, { status: 201 });
    } catch (error) {
        console.error("Error creating universal variable:", error);
        return NextResponse.json(
            { error: "Failed to create universal variable" },
            { status: 500 }
        );
    }
}