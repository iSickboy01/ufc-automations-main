// SaveButton.tsx
import { useWorkflowState } from "@/components/automation-editor/workflow-provider";
import { SaveIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateWorkflow } from "@/app/actions";
import { useRouter } from "next/navigation";

export function SaveButton({ workflowDraft }: { workflowDraft: any }) {
  const router = useRouter();
  const graph = useWorkflowState();

  const handleSave = async () => {
    const updatedWorkflow = {
      ...workflowDraft,
      workflow: {
        actions: graph.nodes
          .filter((node) => node.id !== "$source")
          .map((node) => ({
            id: node.id,
            name: node.data.label,
            kind: node.data.kind,
            inputs: node.data.inputs,
          })),
        edges: graph.edges.map((edge) => ({
          from: edge.source,
          to: edge.target,
          conditional: edge.data?.conditional,
        })),
      },
    };

    await updateWorkflow(updatedWorkflow);
    router.push("/dashboard/automation");
  };

  return (
    <Button onClick={handleSave} className="bg-blue-600 text-white">
      <SaveIcon className="mr-2 h-4 w-4" /> Save changes
    </Button>
  );
}