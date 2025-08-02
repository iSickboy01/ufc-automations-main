"use client";
import React, { useMemo, useCallback } from "react";
import { WorkflowProvider, useWorkflow } from "./workflow-provider";
import EditorCanvas from "./editor-canvas";
import NodeInspector from "./node-inspector";
import { actions } from "@/lib/inngest/workflowActions";
import { SaveButton } from "./save-button";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
    CardFooter,
} from "@/components/ui/card";
import type { Workflow } from "@/lib/supabase/types";

import type { Node, Edge } from "reactflow";
import { MarkerType } from "reactflow";

interface NewAutomationEditorProps {
    workflow?: Workflow;
    initialNodes?: Node[];
    initialEdges?: Edge[];
    onChange?: (nodes: Node[], edges: Edge[]) => void;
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
        type: "custom",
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
        type: "custom",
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
                type: "custom",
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
                type: "custom",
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

            // Add branch nodes
            allNodes.push(trueBranchNode, falseBranchNode);

            // Add conditional edges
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
                        ref: "!ref($.output.result)",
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
    });

    return { nodes: allNodes, edges: allEdges };
}

function NewAutomationEditorInner({ workflow }: { workflow?: Workflow }) {
    const { nodes, edges } = useWorkflow();

    // Convert workflow to initial nodes/edges
    const initialData = useMemo(() => {
        if (workflow) {
            return convertToReactFlowFormat(workflow);
        }
        return { nodes: [], edges: [] };
    }, [workflow]);



    const router = useRouter();

    return (
        <div className="flex h-screen bg-gray-50">
            {/* Main Editor Area */}
            <div className="flex-1 relative">
                {/* Top Navigation Bar - Inside the editor area */}
                <div className="absolute top-0 left-4 right-4 z-20 flex items-center justify-between bg-white/90 backdrop-blur-sm border border-gray-200 rounded-lg px-4 py-2 shadow-sm">
                    {/* Back Button */}
                    <Button
                        variant="ghost"
                        onClick={() => router.push("/dashboard/automation")}
                        className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Workflows
                    </Button>

                    {/* Save Button */}
                    <SaveButton workflowDraft={workflow} />
                </div>

                <EditorCanvas
                    actions={actions}
                    initialNodes={initialData.nodes}
                    initialEdges={initialData.edges}
                />
            </div>

            {/* Node Inspector Sidebar */}
            <div className="w-80 border-l bg-white">
                <NodeInspector />
            </div>
        </div>
    );
}

export default function NewAutomationEditor({
    workflow,
    initialNodes = [],
    initialEdges = [],
    onChange
}: NewAutomationEditorProps) {
    return (
        <WorkflowProvider initialNodes={initialNodes} initialEdges={initialEdges}>
            <NewAutomationEditorInner workflow={workflow} />
        </WorkflowProvider>
    );
} 