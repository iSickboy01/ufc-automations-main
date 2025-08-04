"use client";
import React, { useState, useContext } from "react";
import { Handle, Position, NodeProps, MarkerType } from "reactflow";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import ActionSelectionDialog from "./action-selection-dialog";
import type { EnhancedAction } from "@/lib/inngest/workflowActions";
import { useWorkflow } from "./workflow-provider";
import { nanoid } from "nanoid";
import { useActions } from "./actions-context";

interface CustomNodeData {
    label: string;
    kind: string;
    inputs?: Record<string, any>;
    isTrigger?: boolean;
    isBranch?: boolean;
    category?: string;
    icon?: string;
}

export default function CustomNode({ data, id, xPos, yPos }: NodeProps<CustomNodeData>) {
    const [showActionDialog, setShowActionDialog] = useState(false);
    const { nodes, setNodes, setEdges, setSelectedNodeId } = useWorkflow();

    // Get actions from context
    const actions = useActions();

    const handleAddAction = (selectedAction: EnhancedAction) => {
        // Check if current node is an if/else action
        const isCurrentNodeIfElse = data.kind === "custom:if";

        if (isCurrentNodeIfElse) {
            // For if/else nodes, create branch nodes
            handleAddBranchToIfElse(selectedAction);
        } else {
            // For regular nodes, create simple linear connection
            handleAddLinearAction(selectedAction);
        }
    };

    const handleAddLinearAction = (selectedAction: EnhancedAction) => {
        // Create new node
        const newNodeId = nanoid();
        const newNode = {
            id: newNodeId,
            type: "custom",
            position: {
                x: xPos || 0,
                y: (yPos || 0) + 120, // Position below current node
            },
            data: {
                label: selectedAction.name,
                kind: selectedAction.kind,
                inputs: {},
                category: selectedAction.category,
                icon: selectedAction.icon,
            },
        };

        // Create edge connecting current node to new node
        const newEdge = {
            id: `${id}-${newNodeId}`,
            source: id,
            target: newNodeId,
            type: "default",
            markerEnd: { type: MarkerType.ArrowClosed },
            data: {},
        };

        // Add new node and edge
        setNodes((prevNodes) => [...prevNodes, newNode]);
        setEdges((prevEdges) => [...prevEdges, newEdge]);

        // Select the new node to show its inspector
        setSelectedNodeId(newNodeId);
    };

    const handleAddBranchToIfElse = (selectedAction: EnhancedAction) => {
        // Create branch nodes for if/else
        const trueBranchId = `${id}-true-branch`;
        const falseBranchId = `${id}-false-branch`;

        // Check if branch nodes already exist
        const existingTrueBranch = nodes.find(n => n.id === trueBranchId);
        const existingFalseBranch = nodes.find(n => n.id === falseBranchId);

        if (!existingTrueBranch) {
            // Create True branch node
            const trueBranchNode = {
                id: trueBranchId,
                type: "custom",
                position: { x: (xPos || 0) - 150, y: (yPos || 0) + 150 },
                data: {
                    label: "True Branch",
                    kind: "placeholder",
                    inputs: {},
                    isBranch: true,
                    branchType: "true"
                },
            };

            // Create True branch edge
            const trueEdge = {
                id: `edge-${id}-${trueBranchId}`,
                source: id,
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

            setNodes((prevNodes) => [...prevNodes, trueBranchNode]);
            setEdges((prevEdges) => [...prevEdges, trueEdge]);
        }

        if (!existingFalseBranch) {
            // Create False branch node
            const falseBranchNode = {
                id: falseBranchId,
                type: "custom",
                position: { x: (xPos || 0) + 150, y: (yPos || 0) + 150 },
                data: {
                    label: "False Branch",
                    kind: "placeholder",
                    inputs: {},
                    isBranch: true,
                    branchType: "false"
                },
            };

            // Create False branch edge
            const falseEdge = {
                id: `edge-${id}-${falseBranchId}`,
                source: id,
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

            setNodes((prevNodes) => [...prevNodes, falseBranchNode]);
            setEdges((prevEdges) => [...prevEdges, falseEdge]);
        }

        // Now add the selected action to the appropriate branch
        // For now, let's add it to the True branch
        const targetBranchId = existingTrueBranch ? trueBranchId : `${id}-true-branch`;

        const actionNodeId = nanoid();
        const actionNode = {
            id: actionNodeId,
            type: "custom",
            position: {
                x: (xPos || 0) - 150,
                y: (yPos || 0) + 300, // Position below the branch node
            },
            data: {
                label: selectedAction.name,
                kind: selectedAction.kind,
                inputs: {},
                category: selectedAction.category,
                icon: selectedAction.icon,
            },
        };

        // Create edge from branch to action
        const actionEdge = {
            id: `${targetBranchId}-${actionNodeId}`,
            source: targetBranchId,
            target: actionNodeId,
            type: "default",
            markerEnd: { type: MarkerType.ArrowClosed },
            data: {},
        };

        setNodes((prevNodes) => [...prevNodes, actionNode]);
        setEdges((prevEdges) => [...prevEdges, actionEdge]);

        // Select the new action node
        setSelectedNodeId(actionNodeId);
    };

    const handleNodeClick = () => {
        setSelectedNodeId(id);
    };

    const handleDeleteNode = () => {
        setNodes((prevNodes) => prevNodes.filter((node) => node.id !== id));
        setEdges((prevEdges) =>
            prevEdges.filter((edge) => edge.source !== id && edge.target !== id)
        );
        setSelectedNodeId(null);
    };

    // Get icon component based on action kind or category
    const getIconComponent = () => {
        const iconMap: { [key: string]: React.ComponentType<any> } = {
            mail: () => <Mail className="w-3 h-3" />,
            "message-square": () => <MessageSquare className="w-3 h-3" />,
            webhook: () => <Webhook className="w-3 h-3" />,
            database: () => <Database className="w-3 h-3" />,
            hash: () => <Hash className="w-3 h-3" />,
            clock: () => <Clock className="w-3 h-3" />,
            split: () => <Split className="w-3 h-3" />,
            zap: () => <Zap className="w-3 h-3" />,
        };

        if (data.icon && iconMap[data.icon]) {
            return iconMap[data.icon];
        }

        const categoryIconMap: { [key: string]: React.ComponentType<any> } = {
            communication: () => <Mail className="w-3 h-3" />,
            integration: () => <Webhook className="w-3 h-3" />,
            data: () => <Database className="w-3 h-3" />,
            logic: () => <Hash className="w-3 h-3" />,
        };

        return categoryIconMap[data.category || "communication"] || (() => <Zap className="w-3 h-3" />);
    };

    const IconComponent = getIconComponent();

    return (
        <>
            <div
                className={`relative group min-w-[120px] max-w-[160px] ${data.isTrigger
                    ? "bg-gradient-to-r from-blue-500 to-blue-600 text-white"
                    : "bg-white border-2 border-gray-200 hover:border-blue-300"
                    } rounded-lg shadow-md transition-all duration-200`}
                onClick={handleNodeClick}
            >
                {/* Node Content */}
                <div className="p-2">
                    <div className="flex items-center gap-1.5">
                        <div className={`flex-shrink-0 ${data.isTrigger ? "text-white" : "text-gray-600"
                            }`}>
                            <IconComponent />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h3 className={`text-xs font-medium truncate ${data.isTrigger ? "text-white" : "text-gray-900"
                                }`}>
                                {data.label}
                            </h3>
                            {data.kind && (
                                <p className={`text-xs ${data.isTrigger ? "text-blue-100" : "text-gray-500"
                                    }`}>
                                    {data.kind}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Plus Button - Show on all nodes except branches */}
                {!data.isBranch && (
                    <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
                        <Button
                            size="sm"
                            className="w-8 h-8 rounded-full bg-blue-500 hover:bg-blue-600 text-white shadow-xl border-2 border-white"
                            onClick={(e) => {
                                e.stopPropagation();
                                setShowActionDialog(true);
                            }}
                        >
                            <Plus className="w-4 h-4" />
                        </Button>
                    </div>
                )}

                {/* Delete Button - Show on hover */}
                <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <Button
                        size="sm"
                        variant="destructive"
                        className="w-6 h-6 rounded-full"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteNode();
                        }}
                    >
                        <Trash2 className="w-3 h-3" />
                    </Button>
                </div>

                {/* Handles - For manual connections */}
                {data.isTrigger && (
                    <Handle
                        type="source"
                        position={Position.Bottom}
                        className="w-3 h-3 bg-gray-400"
                    />
                )}
                {!data.isTrigger && (
                    <>
                        <Handle
                            type="target"
                            position={Position.Top}
                            className="w-3 h-3 bg-gray-400"
                        />
                        <Handle
                            type="source"
                            position={Position.Bottom}
                            className="w-3 h-3 bg-gray-400"
                        />
                    </>
                )}

            </div>

            {/* Action Selection Dialog */}
            <ActionSelectionDialog
                isOpen={showActionDialog}
                onClose={() => setShowActionDialog(false)}
                onSelectAction={handleAddAction}
                actions={actions}
            />
        </>
    );
}

// Import icons
import {
    Mail,
    MessageSquare,
    Webhook,
    Database,
    Hash,
    Clock,
    Split,
    Zap
} from "lucide-react"; 