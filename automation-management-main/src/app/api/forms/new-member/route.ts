import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { inngest } from '@/lib/inngest/client';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { email, ...rest } = body;
        if (!email) {
            return NextResponse.json({ error: 'Missing email' }, { status: 400 });
        }

        const supabase = await createClient();

        // Lookup lead by email only
        const { data: lead, error } = await supabase
            .from('leads')
            .select('*')
            .eq('email', email)
            .single();

        if (error || !lead) {
            return NextResponse.json({ error: 'Lead not found' }, { status: 400 });
        }

        if (lead.status !== 'new') {
            return NextResponse.json({ error: 'Lead already processed' }, { status: 400 });
        }

        // Mark as used
        const { error: updateError } = await supabase
            .from('leads')
            .update({ status: 'used', last_activity_at: new Date().toISOString() })
            .eq('id', lead.id);

        if (updateError) {
            return NextResponse.json({ error: 'Failed to mark lead as used' }, { status: 500 });
        }

        // Send Inngest event
        await inngest.send({
            name: 'new_member_form.submitted',
            data: {
                // Include all lead data (database format with underscores)
                ...lead,
                // Include any additional form data
                ...rest,
                // Explicitly provide camelCase alternatives for template compatibility
                firstName: lead.first_name,
                lastName: lead.last_name,
                fullName: lead.full_name,
                companyName: lead.company_name,
                gymLocation: lead.gym_location,
                submittedAt: lead.submitted_at,
                lastActivityAt: lead.last_activity_at,
                // Ensure underscore format is also available (in case lead object doesn't have them)
                first_name: lead.first_name,
                last_name: lead.last_name,
                full_name: lead.full_name,
                company_name: lead.company_name,
                gym_location: lead.gym_location,
                submitted_at: lead.submitted_at,
                last_activity_at: lead.last_activity_at,
            },
        });

        return NextResponse.json({ success: true });
    } catch (err) {
        return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }
} 