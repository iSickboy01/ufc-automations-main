import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { inngest } from '@/lib/inngest/client';

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  try {
    const { email } = await request.json();

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    const { data: lead, error } = await supabase
      .from('leads')
      .select('id, email, tags')
      .ilike('email', email)
      .single();

    const emailExists = !!lead;
    const leadData = emailExists ? lead : null;

     // Send to Inngest workflow
     await inngest.send({
      name: 'recover_employee_key_form.submitted',
       data: {
         email,
         emailExists,
         leadData,
         timestamp: new Date().toISOString(),
         // If lead exists, provide template-compatible field formats
         ...(leadData ? {
           // CamelCase format
           firstName: leadData.first_name,
           lastName: leadData.last_name,
           fullName: leadData.full_name,
           companyName: leadData.company_name,
           gymLocation: leadData.gym_location,
           phone: leadData.phone,
           // Underscore format (ensure availability)
           first_name: leadData.first_name,
           last_name: leadData.last_name,
           full_name: leadData.full_name,
           company_name: leadData.company_name,
           gym_location: leadData.gym_location,
           submitted_at: leadData.submitted_at,
         } : {}),
       },
     });

    return NextResponse.json({
      success: true,
      message: 'Email processed and sent to workflow',
      emailExists,
      ...(leadData ? { leadData } : {})
    });

  } catch (error) {
    console.error('Error processing email check:', error);

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
