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
