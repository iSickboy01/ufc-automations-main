'use server';

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { inngest } from '@/lib/inngest/client';

interface FormData {
  companyName: string;
  contactName: string;
  contactTitle: string;
  contactEmail: string;
  employeeCount: string;
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const body: FormData = await req.json();
    const {
      companyName,
      contactName,
      contactTitle,
      contactEmail,
      employeeCount,
    } = body;

    const missingFields = Object.entries(body)
      .filter(([_, value]) => !value || value.trim() === '')
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }

    // Split contactName
    const [firstName, ...rest] = contactName.trim().split(' ');
    const lastName = rest.join(' ') || '';

    // Create full address placeholder
    const address = {
      street: '',
      city: '',
      state: '',
      postalCode: '',
      full: '',
    };

    const submittedAt = new Date().toISOString();


    const { data: lead, error: insertError } = await supabase
      .from('leads')
      .upsert({
        first_name: firstName,
        last_name: lastName,
        full_name: contactName,
        email: contactEmail,
        phone: '',
        address,
        company_address: address,
        company_name: companyName,
        job_title: contactTitle,
        employee_list_size: employeeCount,
        submitted_at: submittedAt,
        last_activity_at: submittedAt,
        source: 'corporate-wellness-form',
        status: 'new',
        has_password: false,
      }, { onConflict: 'email' })  // prevent unique constraint error
      .select('*')
      .single();


    if (insertError) {
      console.error('Error saving lead:', insertError);
      return NextResponse.json({ error: 'Database insert failed' }, { status: 500 });
    }

    // Send Inngest event
    await inngest.send({
      name: 'corporate_wellness_form.submitted',
      data: {
        leadId: lead.id,
        // CamelCase format
        firstName,
        lastName,
        fullName: contactName,
        email: contactEmail,
        companyName,
        contactTitle,
        employeeCount,
        submittedAt,
        // Underscore format for template compatibility
        first_name: firstName,
        last_name: lastName,
        full_name: contactName,
        company_name: companyName,
        contact_title: contactTitle,
        employee_count: employeeCount,
        submitted_at: submittedAt,
      },
    });

    return NextResponse.json({
      message: 'Corporate wellness request submitted successfully',
      eligibleForSponsorship: true,
      minimumEnrollment: 6,
    });
  } catch (error) {
    console.error('Error in corporate wellness handler:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}