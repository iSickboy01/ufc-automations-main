// components/AutomationEditorLayout.tsx
"use client";

import { useState, useMemo, useCallback } from "react";
import { WorkflowProvider, useWorkflowState } from "@/components/automation-editor/workflow-provider";
import EditorCanvas from "@/components/automation-editor/editor-canvas";
import ActionSidebar from "@/components/automation-editor/action-sidebar";
import NodeConfigSidebar from "@/components/automation-editor/node-inspector";
import { actions as availableActions } from "@/lib/inngest/workflowActions";
import { SaveButton } from "@/components/automation-editor/save-button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import type { Workflow } from "@/lib/supabase/types";
import { updateWorkflow } from "@/app/actions";
import { useRouter } from "next/navigation";
import type { Node, Edge } from "reactflow";

interface AutomationEditorLayoutProps {
  workflow: Workflow;
}

export default function AutomationEditorLayout({ workflow }: AutomationEditorLayoutProps) {
  const router = useRouter();
  const [workflowDraft, setWorkflowDraft] = useState(workflow);

  const parsedWorkflow = useMemo(() => {
    const wf = workflow.workflow || { actions: [], edges: [] };
    const actions = wf.actions || [];
    const edges = wf.edges || [];

    const initialNodes: Node[] = [
      {
        id: "$source",
        type: "input",
        position: { x: 250, y: 0 },
        data: {
          label: workflow.trigger || "Trigger",
          isTrigger: true,
        },
      },
      ...actions.map((action, idx) => ({
        id: action.id || `action-${idx}-${Date.now()}`,
        type: "default",
        position: { x: 250, y: (idx + 1) * 120 },
        data: {
          label: action.name,
          kind: action.kind,
          inputs: action.inputs || {},
        },
      })),
    ];

    const initialEdges: Edge[] = edges.map((edge, idx) => {
      const conditional = edge.conditional;
    
      let label: string | undefined;
    
      if (conditional?.type === "if") {
        label = "True";
      } else if (conditional?.type === "else") {
        label = "False";
      } else if (conditional?.type === "match") {
        label = `Match: ${conditional.value}`;
      }
    
      return {
        id: `edge-${idx}-${Date.now()}`,
        source: edge.from,
        target: edge.to,
        type: "default",
        label,
        data: conditional ? { conditional } : undefined,
      };
    });    

    return { initialNodes, initialEdges };
  }, [workflow.workflow]);

  const handleSave = useCallback(async () => {
    const graph = useWorkflowState();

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
  }, [workflowDraft, router]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Automation Editor</h2>
      </div>
      <Card>
        <WorkflowProvider>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>{workflow.name}</CardTitle>
                <CardDescription>{workflow.description}</CardDescription>
              </div>
              <SaveButton workflowDraft={workflowDraft} />
            </div>
          </CardHeader>
          <CardContent>
          <div className="grid grid-cols-[1fr_320px_320px] h-[calc(100vh-350px)] min-h-[600px] overflow-hidden gap-4">
              <EditorCanvas
                actions={availableActions}
                initialNodes={parsedWorkflow.initialNodes}
                initialEdges={parsedWorkflow.initialEdges}
              />
              <ActionSidebar actions={availableActions} />
              <NodeConfigSidebar />
            </div>
          </CardContent>
          <CardFooter></CardFooter>
        </WorkflowProvider>
      </Card>
    </div>
  );
}
