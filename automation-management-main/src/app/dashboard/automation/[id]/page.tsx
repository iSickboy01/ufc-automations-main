import NewAutomationEditor from "@/components/automation-editor/new-automation-editor";
import AutomationNavigation from "@/components/automation-editor/automation-navigation";
import { WorkflowProvider } from "@/components/automation-editor/workflow-provider";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

export default async function AutomationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();

  const { data: workflow } = await supabase
    .from("workflows")
    .select("*")
    .eq("id", id)
    .single();

  if (!workflow) return notFound();

  return (
    <WorkflowProvider initialNodes={[]} initialEdges={[]}>
      <div className="h-screen flex flex-col">
        {/* Top Navigation Bar - Spans entire page */}
        <AutomationNavigation workflow={workflow} />

        {/* Editor Area - Takes remaining height */}
        <div className="flex-1">
          <NewAutomationEditor workflow={workflow} />
        </div>
      </div>
    </WorkflowProvider>
  );
}
