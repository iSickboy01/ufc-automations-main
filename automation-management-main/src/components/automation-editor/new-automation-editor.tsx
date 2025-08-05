"use client";
import React, { useMemo, useCallback } from "react";
import { WorkflowProvider, useWorkflow } from "./workflow-provider";
import EditorCanvas from "./editor-canvas";
import NodeInspector from "./node-inspector";
import { actions } from "@/lib/inngest/workflowActions";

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
        console.log("❌ No workflow data provided");
        return { nodes: [], edges: [] };
    }

    console.log("🔄 Converting workflow data:", {
        hasWorkflow: !!workflowData.workflow,
        hasUIState: !!workflowData.ui_state,
        uiStateNodes: workflowData.ui_state?.nodes?.length || 0,
        uiStateEdges: workflowData.ui_state?.edges?.length || 0,
    });

    // If we have stored UI state, use that for complete fidelity
    if (workflowData.ui_state && 
        workflowData.ui_state.nodes && 
        Array.isArray(workflowData.ui_state.nodes) && 
        workflowData.ui_state.nodes.length > 0) {
        
        console.log("✅ Restoring from UI state:", workflowData.ui_state.nodes.length, "nodes");
        console.log("📍 Restored node positions:", workflowData.ui_state.nodes.map((n: any) => ({ 
            id: n.id, 
            label: n.data?.label,
            x: n.position?.x, 
            y: n.position?.y 
        })));
        
        // Validate and clean up the UI state nodes
        const validNodes = workflowData.ui_state.nodes.filter((node: any) => 
            node && node.id && node.position && typeof node.position.x === 'number' && typeof node.position.y === 'number'
        );
        
        const validEdges = (workflowData.ui_state.edges || []).filter((edge: any) => 
            edge && edge.source && edge.target
        );
        
        if (validNodes.length !== workflowData.ui_state.nodes.length) {
            console.warn("⚠️ Some nodes were invalid and filtered out:", 
                workflowData.ui_state.nodes.length - validNodes.length, "removed");
        }
        
        return {
            nodes: validNodes,
            edges: validEdges,
        };
    }

    console.log("⚠️ No valid UI state found, reconstructing from workflow data");
    console.log("🔧 Workflow structure:", {
        actionsCount: workflowData.workflow?.actions?.length || 0,
        edgesCount: workflowData.workflow?.edges?.length || 0,
    });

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

    // Convert actions to nodes with smart positioning for if/else branches
    const actionNodes: Node[] = actions.map((action: any, index: number) => {
        // Check if this action is connected to an if/else node
        const incomingEdge = edges.find((edge: any) => edge.to === action.id);
        let xPosition = 250; // Default x position
        let yPosition = (index + 1) * 120; // Default Y position based on index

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
                
                // For branched actions, try to position them better vertically
                // Find the parent action's index to position relative to it
                const parentIndex = actions.findIndex((a: any) => a.id === incomingEdge.from);
                if (parentIndex !== -1) {
                    yPosition = (parentIndex + 1) * 120 + 120; // Position after parent
                }
            }
        }

        console.log(`🔧 Reconstructing action "${action.name}" at position (${xPosition}, ${yPosition})`);

        return {
            id: action.id || `action-${index}-${Date.now()}`,
            type: "custom",
            position: { x: xPosition, y: yPosition },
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

function NewAutomationEditorInner({ workflow }: { workflow?: Workflow }) {
    const { nodes, edges } = useWorkflow();

    // Convert workflow to initial nodes/edges
    const initialData = useMemo(() => {
        if (workflow) {
            return convertToReactFlowFormat(workflow);
        }
        return { nodes: [], edges: [] };
    }, [workflow]);



    return (
        <div className="flex h-full bg-gray-50">
            {/* Main Editor Area */}
            <div className="flex-1 relative">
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
    return <NewAutomationEditorInner workflow={workflow} />;
} 