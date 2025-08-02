import NewAutomationEditor from "@/components/automation-editor/new-automation-editor";
import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";

export default async function AutomationPage({
  params,
}: {
  params: { id: string };
}) {
  const { id } = await params;

  const supabase = await createClient();

  const { data: workflow } = await supabase
    .from("workflows")
    .select("*")
    .eq("id", id)
    .single();

  if (!workflow) return notFound();

  return <NewAutomationEditor workflow={workflow} />;
}
