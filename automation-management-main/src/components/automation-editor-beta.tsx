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
  if (workflowData.ui_state) {
    return {
      nodes: workflowData.ui_state.nodes || [],
      edges: workflowData.ui_state.edges || [],
    };
  }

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

  // Convert actions to nodes
  const actionNodes: Node[] = actions.map((action: any, index: number) => ({
    id: action.id || `action-${index}-${Date.now()}`,
    type: "default",
    position: { x: 250, y: (index + 1) * 120 },
    data: {
      label: action.name,
      kind: action.kind,
      inputs: action.inputs || {},
    },
  }));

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

  // Handle if/else branching - create branch nodes for conditional actions
  const allNodes = [triggerNode, ...actionNodes];
  const allEdges = [...flowEdges];

  actionNodes.forEach(node => {
    if (node.data.kind === "custom:if") {
      // Create branch nodes
      const trueBranchId = `${node.id}-true-branch`;
      const falseBranchId = `${node.id}-false-branch`;

      const trueBranchNode: Node = {
        id: trueBranchId,
        type: "default",
        position: { x: node.position.x - 150, y: node.position.y + 150 },
        data: {
          label: "True Branch",
          kind: "placeholder",
          inputs: {},
          isBranch: true,
          branchType: "true"
        },
        style: {
          background: '#dcfce7',
          border: '2px solid #10b981',
          borderRadius: '8px',
        }
      };

      const falseBranchNode: Node = {
        id: falseBranchId,
        type: "default", 
        position: { x: node.position.x + 150, y: node.position.y + 150 },
        data: {
          label: "False Branch",
          kind: "placeholder",
          inputs: {},
          isBranch: true,
          branchType: "false"
        },
        style: {
          background: '#fef2f2',
          border: '2px solid #ef4444',
          borderRadius: '8px',
        }
      };

      allNodes.push(trueBranchNode, falseBranchNode);

      // Create branch edges if they don't already exist
      const hasExistingBranches = allEdges.some(edge => 
        edge.source === node.id && (edge.target === trueBranchId || edge.target === falseBranchId)
      );

      if (!hasExistingBranches) {
        const trueEdge: Edge = {
          id: `edge-${node.id}-${trueBranchId}`,
          source: node.id,
          target: trueBranchId,
          type: "default",
          label: "True",
          data: {
            conditional: {
              type: "if",
              ref: "!ref($.output.result)",
            },
          },
          markerEnd: { type: MarkerType.ArrowClosed },
          style: {
            stroke: '#10b981',
            strokeWidth: 2,
          },
        };

        const falseEdge: Edge = {
          id: `edge-${node.id}-${falseBranchId}`,
          source: node.id,
          target: falseBranchId,
          type: "default",
          label: "False",
          data: {
            conditional: {
              type: "else",
              ref: "!ref($.result)",
            },
          },
          markerEnd: { type: MarkerType.ArrowClosed },
          style: {
            stroke: '#ef4444',
            strokeWidth: 2,
          },
        };

        allEdges.push(trueEdge, falseEdge);
      }
    }
  });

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