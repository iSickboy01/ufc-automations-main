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
    const { nodes, edges, setNodes, setEdges, setSelectedNodeId } = useWorkflow();

    // Get actions from context
    const actions = useActions();

    const handleAddAction = (selectedAction: EnhancedAction) => {
        // Create new node
        const newNodeId = nanoid();
        
        // Check if this is an if/else node - only if/else nodes should allow branching
        const isIfElseNode = data.kind === "custom:if";
        
        if (isIfElseNode) {
            // For if/else nodes, position actions on different branches to avoid overlap
            const existingBranchConnections = edges.filter(edge => edge.source === id);
            const leftBranchOffset = existingBranchConnections.length % 2 === 0 ? -150 : 150; // Alternate between left and right
            
            const newNode = {
                id: newNodeId,
                type: "custom",
                position: {
                    x: (xPos || 0) + leftBranchOffset, // Offset to left or right
                    y: (yPos || 0) + 150 + (Math.floor(existingBranchConnections.length / 2) * 120), // Stack vertically
                },
                data: {
                    label: selectedAction.name,
                    kind: selectedAction.kind,
                    inputs: {},
                    category: selectedAction.category,
                    icon: selectedAction.icon,
                },
            };

            const newEdge = {
                id: `${id}-${newNodeId}`,
                source: id,
                target: newNodeId,
                type: "default",
                data: {
                    conditional: {
                        type: existingBranchConnections.length % 2 === 0 ? "if" : "else",
                        ref: "!ref($.output.result)"
                    }
                },
                label: existingBranchConnections.length % 2 === 0 ? "True" : "False",
                markerEnd: { type: MarkerType.ArrowClosed },
                style: {
                    stroke: existingBranchConnections.length % 2 === 0 ? '#10b981' : '#ef4444',
                    strokeWidth: 2,
                },
            };

            // Add new node and edge
            setNodes((prevNodes) => [...prevNodes, newNode]);
            setEdges((prevEdges) => [...prevEdges, newEdge]);
        } else {
            // For all other nodes, implement sequential insertion
            // First, get the current edges to determine positioning
            const existingOutgoingEdges = edges.filter(edge => edge.source === id);
            
            setNodes((prevNodes) => {
                // Calculate position for the new node
                const newNodeY = (yPos || 0) + 120;
                
                let updatedNodes = [...prevNodes];
                
                if (existingOutgoingEdges.length > 0) {
                    // Get all target nodes that need to be shifted down
                    const targetNodeIds = existingOutgoingEdges.map(edge => edge.target);
                    
                    // Calculate how much we need to shift downstream nodes
                    const shiftAmount = 120; // Same spacing as our new node
                    
                    // Find all nodes that need to be shifted (targets and their downstream nodes)
                    const nodesToShift = new Set<string>();
                    
                    // Add direct target nodes
                    targetNodeIds.forEach(targetId => nodesToShift.add(targetId));
                    
                    // Recursively find all downstream nodes that need to be shifted
                    const findDownstreamNodes = (nodeId: string, visited: Set<string> = new Set()) => {
                        if (visited.has(nodeId)) return;
                        visited.add(nodeId);
                        
                        const outgoingEdges = edges.filter(edge => edge.source === nodeId);
                        outgoingEdges.forEach(edge => {
                            nodesToShift.add(edge.target);
                            findDownstreamNodes(edge.target, visited);
                        });
                    };
                    
                    targetNodeIds.forEach(targetId => findDownstreamNodes(targetId));
                    
                    // Shift all affected nodes down
                    updatedNodes = updatedNodes.map(node => {
                        if (nodesToShift.has(node.id)) {
                            return {
                                ...node,
                                position: {
                                    ...node.position,
                                    y: node.position.y + shiftAmount
                                }
                            };
                        }
                        return node;
                    });
                }
                
                // Create the new node
                const newNode = {
                    id: newNodeId,
                    type: "custom",
                    position: {
                        x: xPos || 0,
                        y: newNodeY,
                    },
                    data: {
                        label: selectedAction.name,
                        kind: selectedAction.kind,
                        inputs: {},
                        category: selectedAction.category,
                        icon: selectedAction.icon,
                    },
                };
                
                return [...updatedNodes, newNode];
            });
            
            setEdges((prevEdges) => {
                // Find existing edges where the current node is the source
                const existingOutgoingEdges = prevEdges.filter(edge => edge.source === id);
                
                if (existingOutgoingEdges.length === 0) {
                    // No existing connections, create a simple edge to the new node
                    const newEdge = {
                        id: `${id}-${newNodeId}`,
                        source: id,
                        target: newNodeId,
                        type: "default",
                        data: {},
                    };
                    return [...prevEdges, newEdge];
                } else {
                    // Insert the new node between current node and its existing targets
                    // 1. Create edge from current node to new node
                    const newEdgeToNewNode = {
                        id: `${id}-${newNodeId}`,
                        source: id,
                        target: newNodeId,
                        type: "default",
                        data: {},
                    };
                    
                    // 2. Update existing edges to come from the new node instead
                    const updatedEdges = prevEdges.map(edge => {
                        if (edge.source === id) {
                            return {
                                ...edge,
                                id: `${newNodeId}-${edge.target}`,
                                source: newNodeId,
                            };
                        }
                        return edge;
                    });
                    
                    return [...updatedEdges, newEdgeToNewNode];
                }
            });
        }

        // Select the new node to show its inspector
        setSelectedNodeId(newNodeId);
    };

    const handleNodeClick = () => {
        setSelectedNodeId(id);
    };

    const handleDeleteNode = () => {
        // Don't delete trigger nodes
        if (id === "$source" || data?.isTrigger) return;

        // Get incoming and outgoing edges before deletion
        const incomingEdges = edges.filter((edge) => edge.target === id);
        const outgoingEdges = edges.filter((edge) => edge.source === id);

        // Get the current node to check its position
        const currentNode = nodes.find(node => node.id === id);
        
        // Update nodes: remove the deleted node and adjust positions
        setNodes((prevNodes) => {
            let updatedNodes = prevNodes.filter((node) => node.id !== id);
            
            // If we're deleting an intermediate node, shift downstream nodes up to close the gap
            if (incomingEdges.length > 0 && outgoingEdges.length > 0 && currentNode) {
                const targetNodeIds = outgoingEdges.map(edge => edge.target);
                const shiftAmount = -120; // Move up by 120px to close the gap
                
                // Find all nodes that need to be shifted up (targets and their downstream nodes)
                const nodesToShift = new Set<string>();
                
                // Add direct target nodes
                targetNodeIds.forEach(targetId => nodesToShift.add(targetId));
                
                // Recursively find all downstream nodes that need to be shifted
                const findDownstreamNodes = (nodeId: string, visited: Set<string> = new Set()) => {
                    if (visited.has(nodeId)) return;
                    visited.add(nodeId);
                    
                    const downstreamEdges = edges.filter(edge => edge.source === nodeId);
                    downstreamEdges.forEach(edge => {
                        nodesToShift.add(edge.target);
                        findDownstreamNodes(edge.target, visited);
                    });
                };
                
                targetNodeIds.forEach(targetId => findDownstreamNodes(targetId));
                
                // Shift all affected nodes up
                updatedNodes = updatedNodes.map(node => {
                    if (nodesToShift.has(node.id)) {
                        return {
                            ...node,
                            position: {
                                ...node.position,
                                y: node.position.y + shiftAmount
                            }
                        };
                    }
                    return node;
                });
            }
            
            return updatedNodes;
        });
        
        // Update edges with auto-relinking
        setEdges((prevEdges) => {
            // Remove all edges connected to the deleted node
            let updatedEdges = prevEdges.filter((edge) => edge.source !== id && edge.target !== id);
            
            // Auto-relink: connect incoming edges to outgoing edges
            if (incomingEdges.length > 0 && outgoingEdges.length > 0) {
                const newBridges = incomingEdges.flatMap((inEdge) =>
                    outgoingEdges.map((outEdge) => ({
                        id: `auto-${inEdge.source}-${outEdge.target}-${Date.now()}`,
                        source: inEdge.source,
                        target: outEdge.target,
                        type: "default" as const,
                        markerEnd: { type: MarkerType.ArrowClosed },
                    }))
                );
                updatedEdges = [...updatedEdges, ...newBridges];
            }
            
            return updatedEdges;
        });
        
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