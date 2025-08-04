// components/EditorCanvas.tsx
"use client";
import { DefaultEdgeWithLabel } from "@/components/automation-editor/dafault-edge-with-label";
import { useWorkflow } from "@/components/automation-editor/workflow-provider";
import React, { useCallback, useEffect, useRef, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
  ReactFlowProvider,
  addEdge,
  useNodesState,
  useEdgesState,
  Connection,
  OnConnect,
  MarkerType,
} from "reactflow";
import { nanoid } from "nanoid";
import type { EnhancedAction } from "@/lib/inngest/workflowActions";
import CustomNode from "./custom-node";
import { ActionsProvider } from "./actions-context";
import "reactflow/dist/style.css";

interface EditorCanvasProps {
  actions: EnhancedAction[];
  initialNodes?: Node[];
  initialEdges?: Edge[];
  onChange?: (nodes: Node[], edges: Edge[]) => void;
}

const edgeTypes = {
  default: DefaultEdgeWithLabel,
};

const nodeTypes = {
  custom: CustomNode,
};

function deepEqual(a: any, b: any) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// Modal component for branch selection
function BranchSelectionModal({
  isOpen,
  onSelect,
  onClose
}: {
  isOpen: boolean;
  onSelect: (branch: 'if' | 'else') => void;
  onClose: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-lg">
        <h3 className="text-lg font-medium mb-4">Choose Branch Type</h3>
        <div className="flex gap-3">
          <button
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            onClick={() => onSelect('if')}
          >
            True Branch
          </button>
          <button
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            onClick={() => onSelect('else')}
          >
            False Branch
          </button>
          <button
            className="px-4 py-2 bg-gray-400 text-white rounded hover:bg-gray-500"
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function EditorCanvasInner({ actions, initialNodes = [], initialEdges = [], onChange }: EditorCanvasProps) {
  const {
    nodes: contextNodes,
    edges: contextEdges,
    setNodes: setContextNodes,
    setEdges: setContextEdges,
    selectedNodeId,
    setSelectedNodeId,
  } = useWorkflow();

  const [showBranchModal, setShowBranchModal] = useState(false);
  const [pendingConnection, setPendingConnection] = useState<Connection | null>(null);

  // Use refs to avoid triggering effects unnecessarily
  const isSyncingFromContext = useRef(false);
  const isSyncingToContext = useRef(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Use React Flow's internal state management
  const [nodes, setNodes, onNodesChange] = useNodesState(contextNodes.length > 0 ? contextNodes : initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(contextEdges.length > 0 ? contextEdges : initialEdges);

  // Helper function to find the trigger/source node
  const findTriggerNode = useCallback(() => {
    return nodes.find(node => node.id === "$source" || node.data?.isTrigger);
  }, [nodes]);

  // Helper function to create If/Else branch nodes
  const createIfElseBranches = useCallback((ifNodeId: string, position: { x: number; y: number }) => {
    const trueBranchId = nanoid();
    const falseBranchId = nanoid();

    const trueBranchNode: Node = {
      id: trueBranchId,
      type: "custom",
      position: { x: position.x - 150, y: position.y + 150 },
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
      position: { x: position.x + 150, y: position.y + 150 },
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

    const trueEdge: Edge = {
      id: `edge-${ifNodeId}-${trueBranchId}`,
      source: ifNodeId,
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
      id: `edge-${ifNodeId}-${falseBranchId}`,
      source: ifNodeId,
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

    return {
      nodes: [trueBranchNode, falseBranchNode],
      edges: [trueEdge, falseEdge]
    };
  }, []);



  // Delete node function with auto-relinking
  const deleteSelectedNode = useCallback(() => {
    if (!selectedNodeId) return;

    const selectedNode = nodes.find(n => n.id === selectedNodeId);
    if (!selectedNode) return;

    // Don't delete trigger nodes
    if (selectedNode.id === "$source" || selectedNode.data?.isTrigger) return;

    const updatedNodes = nodes.filter((n) => n.id !== selectedNodeId);

    let updatedEdges = edges.filter(
      (e) => e.source !== selectedNodeId && e.target !== selectedNodeId
    );

    // Auto relink - connect incoming edges to outgoing edges
    const incomingEdges = edges.filter((e) => e.target === selectedNodeId);
    const outgoingEdges = edges.filter((e) => e.source === selectedNodeId);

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

    setNodes(updatedNodes);
    setEdges(updatedEdges);
    setSelectedNodeId(null);
  }, [selectedNodeId, nodes, edges, setNodes, setEdges, setSelectedNodeId]);

  // Keyboard event handler
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Check if user is currently typing in an input field
      const activeElement = document.activeElement;
      const isTypingInInput = activeElement && (
        activeElement.tagName === 'INPUT' ||
        activeElement.tagName === 'TEXTAREA' ||
        activeElement.tagName === 'SELECT' ||
        (activeElement as HTMLElement).contentEditable === 'true'
      );

      // Only handle delete when canvas is focused, a node is selected, and user is not typing in an input
      if ((event.key === 'Delete' || event.key === 'Backspace') && selectedNodeId && !isTypingInInput) {
        // Prevent default browser behavior
        event.preventDefault();
        deleteSelectedNode();
      }

      // Handle Escape to deselect (but not when typing in inputs)
      if (event.key === 'Escape' && selectedNodeId && !isTypingInInput) {
        setSelectedNodeId(null);
      }
    };

    // Add event listener to document
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedNodeId, deleteSelectedNode, setSelectedNodeId]);

  // Drag and drop handlers
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const reactFlowBounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const dragData = event.dataTransfer.getData("application/reactflow");

      if (!dragData) return;

      try {
        const { action, defaultInputs } = JSON.parse(dragData);
        const position = {
          x: event.clientX - reactFlowBounds.left - 100,
          y: event.clientY - reactFlowBounds.top - 25,
        };

        const id = nanoid();
        const newNode = {
          id,
          type: "custom",
          position,
          data: {
            label: action.name,
            kind: action.kind,
            inputs: defaultInputs,
            category: action.category,
            icon: action.icon,
          },
        };

        // Find the closest node above the drop position
        const closestNode = nodes
          .filter(n => n.position.y < position.y)
          .sort((a, b) => {
            const distA = Math.abs(a.position.y - position.y);
            const distB = Math.abs(b.position.y - position.y);
            return distA - distB;
          })[0];

        if (closestNode) {
          // Get existing outgoing edges from the closest node
          const existingOutgoingEdges = edges.filter(edge => edge.source === closestNode.id);

          // Create edge from closest node to new node
          const newIncomingEdge = {
            id: `edge-${closestNode.id}-${id}`,
            source: closestNode.id,
            target: id,
            type: "default",
            markerEnd: { type: MarkerType.ArrowClosed },
          };

          // Create edges from new node to previous targets
          const reconnectedEdges = existingOutgoingEdges.map(edge => ({
            id: `edge-${id}-${edge.target}`,
            source: id,
            target: edge.target,
            type: "default",
            markerEnd: { type: MarkerType.ArrowClosed },
            ...(edge.data && { data: edge.data }),
            ...(edge.style && { style: edge.style }),
          }));

          // Remove existing outgoing edges and add new edges
          setEdges(prev => prev
            .filter(edge => edge.source !== closestNode.id)
            .concat(newIncomingEdge)
            .concat(reconnectedEdges)
          );
        } else {
          // If no closest node found, connect to trigger if available
          const triggerNode = findTriggerNode();
          if (triggerNode) {
            const edge = {
              id: `edge-${triggerNode.id}-${id}`,
              source: triggerNode.id,
              target: id,
              type: "default",
              markerEnd: { type: MarkerType.ArrowClosed },
            };
            setEdges(prev => [...prev, edge]);
          }
        }

        setNodes(prev => [...prev, newNode]);

        // Handle if/else node creation separately
        if (action.kind === "custom:if") {
          const { nodes: branchNodes, edges: branchEdges } = createIfElseBranches(id, position);
          setNodes(prev => [...prev, ...branchNodes]);
          setEdges(prev => [...prev, ...branchEdges]);
        }

      } catch (error) {
        console.error("Failed to parse drag data:", error);
      }
    },
    [nodes, edges, setNodes, setEdges, findTriggerNode, createIfElseBranches]
  );

  // Sync React Flow state with context when nodes/edges change
  useEffect(() => {
    if (!isSyncingFromContext.current && !deepEqual(contextNodes, nodes)) {
      isSyncingToContext.current = true;
      setContextNodes(nodes);
      onChange?.(nodes, edges);
      setTimeout(() => {
        isSyncingToContext.current = false;
      }, 0);
    }
  }, [nodes, contextNodes, edges, setContextNodes, onChange]);

  useEffect(() => {
    if (!isSyncingFromContext.current && !deepEqual(contextEdges, edges)) {
      isSyncingToContext.current = true;
      setContextEdges(edges);
      onChange?.(nodes, edges);
      setTimeout(() => {
        isSyncingToContext.current = false;
      }, 0);
    }
  }, [edges, contextEdges, nodes, setContextEdges, onChange]);

  // Sync context changes back to React Flow
  useEffect(() => {
    if (!isSyncingToContext.current && !deepEqual(contextNodes, nodes) && contextNodes.length > 0) {
      isSyncingFromContext.current = true;
      setNodes(contextNodes);
      setTimeout(() => {
        isSyncingFromContext.current = false;
      }, 0);
    }
  }, [contextNodes, nodes, setNodes]);

  useEffect(() => {
    if (!isSyncingToContext.current && !deepEqual(contextEdges, edges) && contextEdges.length > 0) {
      isSyncingFromContext.current = true;
      setEdges(contextEdges);
      setTimeout(() => {
        isSyncingFromContext.current = false;
      }, 0);
    }
  }, [contextEdges, edges, setEdges]);

  const createConditionalEdge = (connection: Connection, branchType: 'if' | 'else') => {
    const { source, target } = connection;
    if (!source || !target) return;

    const label = branchType === 'if' ? 'True' : 'False';

    const conditionalEdge: Edge = {
      id: `edge-${source}-${target}-${branchType}-${Date.now()}`,
      source,
      target,
      type: "default",
      label,
      data: {
        conditional: {
          type: branchType,
          ref: "!ref($.output.result)",
        },
      },
      markerEnd: { type: MarkerType.ArrowClosed },
      style: {
        stroke: branchType === 'if' ? '#10b981' : '#ef4444',
        strokeWidth: 2,
      },
    };

    setEdges((eds) => addEdge(conditionalEdge, eds));
  };

  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      const { source, target } = connection;

      if (!source || !target) return;

      const sourceNode = nodes.find((n) => n.id === source);
      const targetNode = nodes.find((n) => n.id === target);

      // Handle If/Else node connections (only if not connecting to existing branch nodes)
      if (sourceNode?.data?.kind === "custom:if" && !targetNode?.data?.isBranch) {
        setPendingConnection(connection);
        setShowBranchModal(true);
        return;
      }

      // Normal edge for all other cases
      const newEdge: Edge = {
        id: `edge-${source}-${target}-${Date.now()}`,
        source,
        target,
        type: "default",
        markerEnd: { type: MarkerType.ArrowClosed },
      };

      setEdges((eds) => addEdge(newEdge, eds));
    },
    [nodes, setEdges]
  );

  const handleBranchSelection = (branchType: 'if' | 'else') => {
    if (pendingConnection) {
      createConditionalEdge(pendingConnection, branchType);
    }
    setShowBranchModal(false);
    setPendingConnection(null);
  };

  const handleBranchModalClose = () => {
    setShowBranchModal(false);
    setPendingConnection(null);
  };

  const handleNodeClick = useCallback(
    (_event: any, node: Node) => {
      if (node.id === "$source" || node.data?.isTrigger) return; // prevent selecting trigger
      setSelectedNodeId(node.id);
    },
    [setSelectedNodeId]
  );

  // Handle canvas click to deselect nodes
  const handlePaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, [setSelectedNodeId]);

  // Function to convert internal state to your JSON format
  const exportToJSON = useCallback(() => {
    const exportEdges = edges.map(edge => ({
      from: edge.source,
      to: edge.target,
      ...(edge.data?.conditional && { conditional: edge.data.conditional })
    }));

    const exportActions = nodes
      .filter(node => node.id !== "$source" && !node.data?.isBranch)
      .map(node => ({
        id: node.id,
        kind: node.data.kind,
        name: node.data.label,
        inputs: node.data.inputs || {}
      }));

    return {
      edges: exportEdges,
      actions: exportActions
    };
  }, [nodes, edges]);

  // Function to import from your JSON format
  const importFromJSON = useCallback((jsonData: any) => {
    if (!jsonData.edges || !jsonData.actions) return;

    // Convert actions to nodes
    const importedNodes = jsonData.actions.map((action: any, index: number) => {
      const baseNode = {
        id: action.id,
        type: "default",
        position: { x: 250, y: (index + 1) * 100 },
        data: {
          label: action.name,
          kind: action.kind,
          inputs: action.inputs,
        },
      };

      return baseNode;
    });

    // Convert edges and recreate branch nodes for if/else
    const importedEdges = jsonData.edges.map((edge: any, index: number) => ({
      id: `imported-edge-${index}`,
      source: edge.from,
      target: edge.to,
      type: "default",
      ...(edge.conditional && {
        label: edge.conditional.type === 'if' ? 'True' : 'False',
        data: { conditional: edge.conditional },
        style: {
          stroke: edge.conditional.type === 'if' ? '#10b981' : '#ef4444',
          strokeWidth: 2,
        },
      }),
      markerEnd: { type: MarkerType.ArrowClosed },
    }));

    // Recreate branch nodes for if/else actions
    const allNodes = [...importedNodes];
    const allEdges = [...importedEdges];

    importedNodes.forEach((node: { data: { kind: string; }; id: string; position: { x: number; y: number; }; }) => {
      if (node.data.kind === "custom:if") {
        const { nodes: branchNodes, edges: branchEdges } = createIfElseBranches(node.id, node.position);
        allNodes.push(...branchNodes);
        allEdges.push(...branchEdges);
      }
    });

    setNodes(allNodes);
    setEdges(allEdges);
  }, [setNodes, setEdges, createIfElseBranches]);

  // Expose these functions for external use if needed
  useEffect(() => {
    // You can attach these to window for debugging or external access
    (window as any).workflowExport = exportToJSON;
    (window as any).workflowImport = importFromJSON;
  }, [exportToJSON, importFromJSON]);

  return (
    <div className="w-full h-full" ref={canvasRef}>
      <ActionsProvider actions={actions}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={handleNodeClick}
          onPaneClick={handlePaneClick}
          onDrop={onDrop}
          onDragOver={onDragOver}
          fitView
          defaultViewport={{ x: 0, y: 0, zoom: 0.6 }}
          snapToGrid
          snapGrid={[16, 16]}
        >
          <Background gap={16} color="#aaa" />
          <MiniMap zoomable pannable />
          <Controls position="top-left" />
        </ReactFlow>
      </ActionsProvider>

      <BranchSelectionModal
        isOpen={showBranchModal}
        onSelect={handleBranchSelection}
        onClose={handleBranchModalClose}
      />

      {/* Keyboard shortcuts hint */}
      {selectedNodeId && (
        <div className="absolute top-4 right-4 bg-white border rounded-lg p-2 shadow-lg text-sm text-gray-600">
          <div className="font-medium mb-1">Selected: {nodes.find(n => n.id === selectedNodeId)?.data?.label}</div>
          <div className="text-xs">
            Press <kbd className="px-1 py-0.5 bg-gray-100 border rounded text-xs">Delete</kbd> or <kbd className="px-1 py-0.5 bg-gray-100 border rounded text-xs">Backspace</kbd> to remove
          </div>
          <div className="text-xs">
            Press <kbd className="px-1 py-0.5 bg-gray-100 border rounded text-xs">Esc</kbd> to deselect
          </div>
        </div>
      )}
    </div>
  );
}

export default function EditorCanvas(props: EditorCanvasProps) {
  return (
    <ReactFlowProvider>
      <EditorCanvasInner {...props} />
    </ReactFlowProvider>
  );
}