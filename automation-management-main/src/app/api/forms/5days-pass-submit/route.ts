import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { inngest } from "@/lib/inngest/client";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const body = await req.json();

  const {
    firstName,
    lastName,
    email,
    phone,
    address,
    city,
    state,
    postalCode
  } = body;

  if (!firstName || !lastName || !email) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const fullName = `${firstName} ${lastName}`;
  const fullAddress = `${address}, ${city}, ${state} ${postalCode}`;

  const { data, error } = await supabase.from("leads").upsert({
    first_name: firstName,
    last_name: lastName,
    full_name: fullName,
    email,
    phone,
    address: {
      street: address,
      city,
      state,
      postalCode,
      full: fullAddress
    },
    source: "5days-pass-form",
    submitted_at: new Date().toISOString(),
    last_activity_at: new Date().toISOString(),
    status: "new"
  }, {
    onConflict: 'email',
  }).select().single();

  if (error) {
    console.error("Supabase error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  //  Send event to Inngest
  await inngest.send({
    name: "5days-pass.submitted",
    data: {
      leadId: data.id,
      email: data.email,
      // Individual fields for template variables
      first_name: data.first_name,
      last_name: data.last_name,
      firstName: data.first_name, // Alternative format
      lastName: data.last_name,   // Alternative format
      fullName: data.full_name,
      phone: data.phone,
      address: data.address,
      // Additional fields
      submittedAt: data.submitted_at,
      source: "5days-pass-form"
    }
  });

  return NextResponse.json({ success: true, leadId: data.id });
}
