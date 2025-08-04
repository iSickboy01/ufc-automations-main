"use client";

import { useWorkflowState } from "@/components/automation-editor/workflow-provider";
import { SaveIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateWorkflow } from "@/app/actions";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SaveButton({ workflowDraft }: { workflowDraft: any }) {
  const router = useRouter();
  const graph = useWorkflowState();
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);

    try {
      // Step 1: Filter out trigger and branch placeholders from actions
      const actions = graph.nodes
        .filter(node => node.id !== "$source" && !node.data?.isTrigger && !node.data?.isBranch)
        .map(node => ({
          id: node.id,
          name: node.data.label,
          kind: node.data.kind,
          inputs: node.data.inputs || {},
        }));

      // Step 2: Build node lookup
      const nodeMap = Object.fromEntries(graph.nodes.map(n => [n.id, n]));

      // Step 3: Process edges
      const edges = graph.edges
        .map(edge => {
          const sourceNode = nodeMap[edge.source];
          const targetNode = nodeMap[edge.target];

          // Handle edges from true/false placeholders to real actions
          if (sourceNode?.data?.isBranch && !targetNode?.data?.isBranch) {
            const branchType = sourceNode.data.branchType; // 'true' or 'false'
            const parentEdge = graph.edges.find(e => e.target === sourceNode.id);
            const parentIfNodeId = parentEdge?.source;

            if (!parentIfNodeId) return null;

            const conditional =
              branchType === "true"
                ? { type: "if", ref: "!ref($.output.result)" }
                : { type: "else", ref: "!ref($.output.result)" };

            return {
              from: parentIfNodeId,
              to: edge.target,
              conditional,
              type: edge.type || "default",
              label: edge.label,
            };
          }

          // Skip direct if-node → action edge if same action is also targeted by a branch
          if (
            sourceNode?.data?.kind === "custom:if" &&
            graph.edges.some(
              e =>
                e.target === edge.target &&
                nodeMap[e.source]?.data?.isBranch
            )
          ) {
            return null;
          }

          // Skip placeholder edges entirely
          if (sourceNode?.data?.isBranch || targetNode?.data?.isBranch) {
            return null;
          }

          // Default edge
          const edgeData: any = {
            from: edge.source,
            to: edge.target,
            type: edge.type || "default",
          };

          if (edge.data?.conditional) {
            edgeData.conditional = edge.data.conditional;
          }

          if (edge.label && !edge.data?.conditional) {
            edgeData.label = edge.label;
          }

          return edgeData;
        })
        .filter(Boolean);

      // Step 4: Save UI state for restoration (excluding placeholder branches)
      const filteredNodes = graph.nodes.filter(node => !node.data?.isBranch);
      const filteredEdges = graph.edges.filter(edge => {
        const sourceNode = nodeMap[edge.source];
        const targetNode = nodeMap[edge.target];
        // Filter out edges connected to placeholder branches
        return !sourceNode?.data?.isBranch && !targetNode?.data?.isBranch;
      });
      
      console.log("💾 Saving UI state:", filteredNodes.length, "nodes,", filteredEdges.length, "edges");
      console.log("💾 Node positions:", filteredNodes.map(n => ({ id: n.id, x: n.position.x, y: n.position.y })));
      
      const workflowUIState = {
        nodes: filteredNodes,
        edges: filteredEdges,
        lastModified: new Date().toISOString(),
      };

      const updatedWorkflow = {
        ...workflowDraft,
        workflow: {
          actions,
          edges,
        },
        ui_state: workflowUIState,
      };

      await updateWorkflow(updatedWorkflow);
      router.push("/dashboard/automation");
    } catch (error) {
      console.error("Failed to save workflow:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Button
      onClick={handleSave}
      disabled={isSaving}
      className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed px-6 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 font-medium"
    >
      <SaveIcon className="w-4 h-4" />
      {isSaving ? "Saving..." : "Save changes"}
    </Button>
  );
}
