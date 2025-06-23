import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    console.log("Creating Supabase client...");
    const supabase = await createClient();

    const { data: workflows, error } = await supabase
      .from("workflows")
      .select("*")
      .order("id");

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ workflows });
  } catch (error) {
    console.error("Route error:", error);
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : "Unknown error" 
    }, { status: 500 });
  }
}