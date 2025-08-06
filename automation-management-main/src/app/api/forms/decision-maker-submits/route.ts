'use server';

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { inngest } from '@/lib/inngest/client';


interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  companyName: string;
  jobTitle: string;
  gymLocation: string;
  employeeListSize: string;
  companyAddress: string;
  city: string;
  state: string;
  postalCode: string;
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const body: FormData = await req.json();

    const {
      firstName,
      lastName,
      email,
      password,
      phone,
      companyName,
      jobTitle,
      gymLocation,
      employeeListSize,
      companyAddress,
      city,
      state,
      postalCode
    } = body;

    const requiredFields = {
      firstName,
      lastName,
      email,
      password,
      phone,
      companyName,
      jobTitle,
      gymLocation,
      employeeListSize,
      companyAddress,
      city,
      state,
      postalCode,
    };

    const missingFields = Object.entries(requiredFields)
      .filter(([_, value]) => !value || value.trim() === '')
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 }
      );
    }

    const submittedAt = new Date().toISOString();
    const fullName = `${firstName} ${lastName}`;


    const address = {
      street: '',
      city,
      state,
      postalCode,
      full: `${city}, ${state} ${postalCode}`
    };

    const companyFullAddress = {
      street: companyAddress,
      city,
      state,
      postalCode,
      full: `${companyAddress}, ${city}, ${state} ${postalCode}`
    };

    const { data: lead, error } = await supabase
      .from('leads')
      .upsert({
        first_name: firstName,
        last_name: lastName,
        full_name: fullName,
        email,
        phone,
        address,
        company_address: companyFullAddress,
        company_name: companyName,
        job_title: jobTitle,
        gym_location: gymLocation,
        employee_list_size: employeeListSize,
        submitted_at: submittedAt,
        last_activity_at: submittedAt,
        source: 'decision-maker-form',
        status: 'new',
        has_password: true,
      })
      .select('*')
      .single();

    if (error) {
      console.error('Supabase insert error:', error);
      return NextResponse.json({ error: 'Database error' }, { status: 500 });
    }

    await inngest.send({
      name: 'decision_makers_form.submitted',
      data: {
        leadId: lead.id,
        // CamelCase format
        firstName,
        lastName,
        fullName,
        email,
        phone,
        companyName,
        employeeKey: '',
        jobTitle,
        gymLocation,
        employeeListSize,
        companyAddress: companyFullAddress.full,
        submittedAt,
        // Underscore format for template compatibility
        first_name: firstName,
        last_name: lastName,
        full_name: fullName,
        company_name: companyName,
        employee_key: '',
        job_title: jobTitle,
        gym_location: gymLocation,
        employee_list_size: employeeListSize,
        company_address: companyFullAddress.full,
        submitted_at: submittedAt,
      },
    });

    const monthsFree =
      employeeListSize.includes('6-49') ? 1 :
        employeeListSize.includes('50-99') ? 2 :
          employeeListSize.includes('100-249') ? 3 :
            employeeListSize.includes('250-499') ? 4 :
              employeeListSize.includes('500-999') ? 5 :
                employeeListSize.includes('1000-1999') ? 6 :
                  employeeListSize.includes('2000-2999') ? 7 :
                    employeeListSize.includes('3000-3999') ? 8 :
                      employeeListSize.includes('4000-4999') ? 9 :
                        employeeListSize.includes('5000+') ? 12 : 0;

    return NextResponse.json({
      message: 'Decision maker registration completed successfully',
      freeMonths: monthsFree,
    });
  } catch (error) {
    console.error('Error processing decision maker registration:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}