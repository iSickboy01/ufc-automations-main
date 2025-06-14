'use server'

import { NextResponse } from 'next/server';
// import { inngest } from '@/lib/inngestClient';
// import { upsertLead } from '@/lib/jsonStorage'; 

interface FormData {
  companyName: string;
  contactName: string;
  contactTitle: string;
  contactEmail: string;
  employeeCount: string;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { 
      companyName,
      contactName,
      contactTitle,
      contactEmail,
      employeeCount
    }: FormData = body;

    // Validate required fields
    const requiredFields = {
      companyName,
      contactName,
      contactTitle,
      contactEmail,
      employeeCount
    };

    const missingFields = Object.entries(requiredFields)
      .filter(([_, value]) => !value || value.trim() === '')
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return NextResponse.json({ 
        error: `Missing required fields: ${missingFields.join(', ')}` 
      }, { status: 400 });
    }

    // Parse contact name into first and last name
    // const nameParts = contactName.trim().split(' ');
    // const firstName = nameParts[0] || '';
    // const lastName = nameParts.slice(1).join(' ') || '';

    // Upsert lead (create new or update existing)
    // const savedLead = await upsertLead({
    //   firstName,
    //   lastName,
    //   fullName: contactName,
    //   email: contactEmail,
    //   phone: '', 
    //   address: {
    //     street: '',
    //     city: '',
    //     state: '',
    //     postalCode: '',
    //     full: ''
    //   },
    //   companyAddress: {
    //     street: '',
    //     city: '',
    //     state: '',
    //     postalCode: '',
    //     full: ''
    //   },
    //   submittedAt: new Date().toISOString(),
    //   source: 'corporate-wellness-form',
    //   companyName,
    //   jobTitle: contactTitle,
    //   gymLocation: '', 
    //   employeeListSize: employeeCount,
    //   employeeKey: '',
    //   hasPassword: false 
    // });

    // // Send Inngest event
    // await inngest.send({
    //   name: 'app/corporate-wellness.submitted',
    //   data: {
    //     leadId: savedLead.id, 
    //     firstName,
    //     lastName,
    //     fullName: contactName,
    //     email: contactEmail,
    //     companyName,
    //     contactTitle,
    //     employeeCount,
    //     submittedAt: savedLead.submittedAt,
    //   },
    // });

    return NextResponse.json({ 
      message: 'Corporate wellness request submitted successfully',
      //leadId: savedLead.id,
      eligibleForSponsorship: true, 
      minimumEnrollment: 6
    });
  } catch (error) {
    console.error('Error processing corporate wellness submission:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}