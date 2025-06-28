import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { inngest } from '@/lib/inngest/client';

export async function POST() {
  const supabase = await createClient();

  try {
    // Fetch all leads
    const { data: leads, error } = await supabase.from('leads').select('id, tags');
    if (error) throw error;

    if (!leads || leads.length === 0) {
      return NextResponse.json({ error: 'No leads found' }, { status: 404 });
    }

    const tagsToAdd = ['vemployee', 'employee-added'];
    let leadsModified = 0;

    // Go through each lead and update tags if needed
    for (const lead of leads) {
      const currentTags: string[] = lead.tags || [];
      const newTags = Array.from(new Set([...currentTags, ...tagsToAdd]));

      // If tags changed, update this lead
      if (newTags.length !== currentTags.length) {
        const { error: updateError } = await supabase
          .from('leads')
          .update({ tags: newTags, last_activity_at: new Date().toISOString() })
          .eq('id', lead.id);

        if (!updateError) leadsModified++;
      }
    }

  
     await inngest.send({
       name: 'employee_tag_form.submitted',
       data: {
         timestamp: new Date().toISOString(),
        totalLeads: leads.length,
         leadsModified,
        addedTags: tagsToAdd,
        leadIds: leads.map(l => l.id)
       }
     });

    return NextResponse.json({
      success: true,
      message: `Processed tags for ${leadsModified} lead(s).`,
      totalLeads: leads.length,
      leadsModified,
      addedTags: tagsToAdd,
    });

  } catch (error) {
    console.error('Error processing bulk employee tags:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
