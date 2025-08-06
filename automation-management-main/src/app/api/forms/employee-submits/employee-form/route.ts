import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { inngest } from '@/lib/inngest/client';

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyName: string;
  gymLocation: string;
}

export async function POST(req: Request) {
  const supabase = await createClient();

  try {
    const body = await req.json();
    const {
      firstName,
      lastName,
      email,
      phone,
      companyName,
      gymLocation,
    }: FormData = body;

    // Validate required fields
    const requiredFields = { firstName, lastName, email, phone, companyName, gymLocation };
    const missingFields = Object.entries(requiredFields)
      .filter(([_, value]) => !value || value.trim() === '')
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }

    // Upsert lead - ONLY the basic form data, no employee_key here
    const fullName = `${firstName} ${lastName}`;
    const submittedAt = new Date().toISOString();

    const { data: existingLead, error: fetchError } = await supabase
      .from('leads')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    let leadId: string | undefined;

    if (existingLead?.id) {
      // Update existing lead - only form fields
      const { error: updateError } = await supabase
        .from('leads')
        .update({
          first_name: firstName,
          last_name: lastName,
          full_name: fullName,
          phone,
          company_name: companyName,
          gym_location: gymLocation,
          source: 'web-form',
          last_activity_at: submittedAt,
          updated_at: submittedAt,
        })
        .eq('id', existingLead.id);

      if (updateError) throw updateError;
      leadId = existingLead.id;

    } else {
      // Insert new lead - only form fields
      const { data: newLead, error: insertError } = await supabase
        .from('leads')
        .insert([
          {
            first_name: firstName,
            last_name: lastName,
            full_name: fullName,
            email,
            phone,
            company_name: companyName,
            gym_location: gymLocation,
            source: 'employee-form',
            submitted_at: submittedAt,
            last_activity_at: submittedAt,
            status: 'new',
            address: {}, // empty address object
            company_address: {}, // empty company_address object
          },
        ])
        .select('id')
        .single();

      if (insertError) throw insertError;
      leadId = newLead.id;
    }

    // Send event to Inngest - let the workflow handle employee_key generation and field updates
    await inngest.send({
      name: 'employee_info_form.submitted',
      data: {
        leadId,
        // CamelCase format
        firstName,
        lastName,
        email,
        phone,
        companyName,
        gymLocation,
        submittedAt,
        // Underscore format for template compatibility
        first_name: firstName,
        last_name: lastName,
        company_name: companyName,
        gym_location: gymLocation,
        submitted_at: submittedAt,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Lead submitted successfully. Processing additional fields...',
        leadId,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error processing gym form submission:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}