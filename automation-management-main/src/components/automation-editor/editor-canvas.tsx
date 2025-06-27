// components/EditorCanvas.tsx
"use client";
import { DefaultEdgeWithLabel } from "@/components/automation-editor/dafault-edge-with-label";
import { useWorkflow } from "@/components/automation-editor/workflow-provider";
import React, { useCallback, useEffect, useRef } from "react";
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
  NodeChange,
  EdgeChange,
} from "reactflow";
import type { EnhancedAction } from "@/lib/inngest/workflowActions";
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

function deepEqual(a: any, b: any) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function EditorCanvasInner({ actions, initialNodes = [], initialEdges = [], onChange }: EditorCanvasProps) {
  const {
    nodes: contextNodes,
    edges: contextEdges,
    setNodes: setContextNodes,
    setEdges: setContextEdges,
    setSelectedNodeId,
  } = useWorkflow();

  // Use refs to avoid triggering effects unnecessarily
  const isSyncingFromContext = useRef(false);
  const isSyncingToContext = useRef(false);

  // Use React Flow's internal state management
  const [nodes, setNodes, onNodesChange] = useNodesState(contextNodes.length > 0 ? contextNodes : initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(contextEdges.length > 0 ? contextEdges : initialEdges);

  // Sync React Flow state with context when nodes/edges change (only if different)
  useEffect(() => {
    if (!deepEqual(contextNodes, nodes)) {
      isSyncingToContext.current = true;
      setContextNodes(nodes);
      onChange?.(nodes, edges);
      isSyncingToContext.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes]);

  useEffect(() => {
    if (!deepEqual(contextEdges, edges)) {
      isSyncingToContext.current = true;
      setContextEdges(edges);
      onChange?.(nodes, edges);
      isSyncingToContext.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edges]);

  // Sync context changes back to React Flow (for external updates)
  useEffect(() => {
    if (!isSyncingToContext.current && !deepEqual(contextNodes, nodes) && contextNodes.length > 0) {
      isSyncingFromContext.current = true;
      setNodes(contextNodes);
      isSyncingFromContext.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextNodes]);

  useEffect(() => {
    if (!isSyncingToContext.current && !deepEqual(contextEdges, edges) && contextEdges.length > 0) {
      isSyncingFromContext.current = true;
      setEdges(contextEdges);
      isSyncingFromContext.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextEdges]);

  const onConnect: OnConnect = useCallback(
    (connection: Connection) => {
      const { source, target, sourceHandle, targetHandle } = connection;

      if (!source || !target) return;

      const sourceNode = nodes.find((n) => n.id === source);

      // Handle If/Else node connections with proper conditional edges
      if (sourceNode?.data?.kind === "custom:if") {
        // Determine if this should be a True or False branch based on user choice
        // For now, we'll create a modal or use sourceHandle to determine the branch
        const branchType = sourceHandle === "true" ? "if" : "else";
        const label = sourceHandle === "true" ? "True" : "False";

        const conditionalEdge: Edge = {
          id: `edge-${source}-${target}-${Date.now()}`,
          source,
          target,
          type: "default",
          label,
          data: {
            conditional: {
              type: branchType,
              ref: `!ref($.actions.${source}.outputs.result)`,
            },
          },
          markerEnd: { type: MarkerType.ArrowClosed },
        };

        setEdges((eds) => addEdge(conditionalEdge, eds));
        return;
      }

      // Normal edge for all other cases
      const newEdge: Edge = {
        id: `edge-${source}-${target}-${Date.now()}`,
        source,
        target,
        sourceHandle,
        targetHandle,
        type: "default",
        markerEnd: { type: MarkerType.ArrowClosed },
      };

      setEdges((eds) => addEdge(newEdge, eds));
    },
    [nodes, setEdges]
  );

  const handleNodeClick = useCallback(
    (_event: any, node: Node) => {
      if (node.id === "$source" || node.data?.isTrigger) return; // prevent selecting trigger
      setSelectedNodeId(node.id);
    },
    [setSelectedNodeId]
  );  

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={handleNodeClick}
        fitView
        snapToGrid
        snapGrid={[16, 16]}
      >
        <Background gap={16} color="#aaa" />
        <MiniMap zoomable pannable />
        <Controls />
      </ReactFlow>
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