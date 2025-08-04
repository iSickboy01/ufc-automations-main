// components/AutomationEditorLayout.tsx
"use client";

import { useState, useMemo, useCallback } from "react";
import { WorkflowProvider, useWorkflow } from "@/components/automation-editor/workflow-provider";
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
import { MarkerType } from "reactflow";

interface AutomationEditorLayoutProps {
  workflow: Workflow;
}

// Convert workflow data to React Flow format with complete fidelity
function convertToReactFlowFormat(workflowData: any): { nodes: Node[], edges: Edge[] } {
  if (!workflowData) {
    return { nodes: [], edges: [] };
  }

  // If we have stored UI state, use that for complete fidelity
  if (workflowData.ui_state && workflowData.ui_state.nodes && workflowData.ui_state.nodes.length > 0) {
    console.log("🔄 Restoring from UI state:", workflowData.ui_state.nodes.length, "nodes");
    return {
      nodes: workflowData.ui_state.nodes || [],
      edges: workflowData.ui_state.edges || [],
    };
  }
  
  console.log("⚠️ No valid UI state found, reconstructing from workflow data");

  // Otherwise, reconstruct from workflow data
  const wf = workflowData.workflow || { actions: [], edges: [] };
  const actions = wf.actions || [];
  const edges = wf.edges || [];

  // Create trigger node
  const triggerNode: Node = {
    id: "$source",
    type: "input",
    position: { x: 250, y: 0 },
    data: {
      label: workflowData.trigger || "Trigger",
      kind: "trigger",
      isTrigger: true,
      inputs: {},
    },
    style: {
      background: '#e0f2fe',
      border: '2px solid #0284c7',
      borderRadius: '8px',
    }
  };

  // Convert actions to nodes with smart positioning for if/else branches
  const actionNodes: Node[] = actions.map((action: any, index: number) => {
    // Check if this action is connected to an if/else node
    const incomingEdge = edges.find((edge: any) => edge.to === action.id);
    let xPosition = 250; // Default x position
    
    if (incomingEdge && incomingEdge.conditional) {
      // This action is part of an if/else branch
      const parentAction = actions.find((a: any) => a.id === incomingEdge.from);
      if (parentAction && parentAction.kind === "custom:if") {
        // Position based on branch type
        if (incomingEdge.conditional.type === "if") {
          xPosition = 100; // Left side for true branch
        } else if (incomingEdge.conditional.type === "else") {
          xPosition = 400; // Right side for false branch
        }
      }
    }
    
    return {
      id: action.id || `action-${index}-${Date.now()}`,
      type: "default",
      position: { x: xPosition, y: (index + 1) * 120 },
      data: {
        label: action.name,
        kind: action.kind,
        inputs: action.inputs || {},
      },
    };
  });

  // Convert edges with proper conditional styling
  const flowEdges: Edge[] = edges.map((edge: any, index: number) => {
    const conditional = edge.conditional;
    let label: string | undefined;
    let edgeStyle = {};

    if (conditional?.type === "if") {
      label = "True";
      edgeStyle = {
        stroke: '#10b981',
        strokeWidth: 2,
      };
    } else if (conditional?.type === "else") {
      label = "False";
      edgeStyle = {
        stroke: '#ef4444',
        strokeWidth: 2,
      };
    } else if (conditional?.type === "match") {
      label = `Match: ${conditional.value}`;
      edgeStyle = {
        stroke: '#8b5cf6',
        strokeWidth: 2,
      };
    }

    return {
      id: `edge-${edge.from}-${edge.to}-${index}`,
      source: edge.from,
      target: edge.to,
      type: "default",
      label,
      data: conditional ? { conditional } : undefined,
      style: edgeStyle,
      markerEnd: { type: MarkerType.ArrowClosed },
    };
  });

  // No longer creating placeholder branch nodes for if/else actions
  const allNodes = [triggerNode, ...actionNodes];
  const allEdges = [...flowEdges];

  return { nodes: allNodes, edges: allEdges };
}

// Inner component that has access to workflow context
function AutomationEditorInner({ workflow }: { workflow: Workflow }) {
  const router = useRouter();
  const { nodes, edges } = useWorkflow();
  

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold">Automation Editor</h2>
      </div>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>{workflow.name}</CardTitle>
              <CardDescription>{workflow.description}</CardDescription>
            </div>
            <SaveButton workflowDraft={workflow} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-[1fr_320px_320px] h-[calc(100vh-350px)] min-h-[600px] overflow-hidden gap-4">
            <EditorCanvas
              actions={availableActions}
            />
            <ActionSidebar actions={availableActions} />
            <NodeConfigSidebar />
          </div>
        </CardContent>
        <CardFooter></CardFooter>
      </Card>
    </div>
  );
}

export default function AutomationEditorLayout({ workflow }: AutomationEditorLayoutProps) {
  // Parse the workflow data to get initial nodes and edges
  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    return convertToReactFlowFormat(workflow);
  }, [workflow]);

  return (
    <WorkflowProvider initialNodes={initialNodes} initialEdges={initialEdges}>
      <AutomationEditorInner workflow={workflow} />
    </WorkflowProvider>
  );
}