// components/automation-editor/workflow-provider.tsx
"use client";
import React, { createContext, useContext, useState, ReactNode, useEffect } from "react";
import type { Node, Edge } from "reactflow";

export interface WorkflowState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  setSelectedNodeId: (id: string | null) => void;
  initializeWorkflow: (initialNodes: Node[], initialEdges: Edge[]) => void;
  resetWorkflow: () => void;
}

const WorkflowContext = createContext<WorkflowState | null>(null);

export const useWorkflow = () => {
  const context = useContext(WorkflowContext);
  if (!context) throw new Error("useWorkflow must be used inside WorkflowProvider");
  return context;
};

// Alias for clarity when accessing full workflow state (recommended for saving)
export const useWorkflowState = useWorkflow;

interface WorkflowProviderProps {
  children: ReactNode;
  initialNodes?: Node[];
  initialEdges?: Edge[];
}

export const WorkflowProvider = ({ 
  children, 
  initialNodes = [], 
  initialEdges = [] 
}: WorkflowProviderProps) => {
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // Initialize workflow with data (useful for loading existing workflows)
  const initializeWorkflow = (newNodes: Node[], newEdges: Edge[]) => {
    setNodes(newNodes);
    setEdges(newEdges);
    setSelectedNodeId(null);
  };

  // Reset workflow to empty state
  const resetWorkflow = () => {
    setNodes([]);
    setEdges([]);
    setSelectedNodeId(null);
  };

  // Initialize on mount if initial data is provided
  useEffect(() => {
    if (initialNodes.length > 0 || initialEdges.length > 0) {
      initializeWorkflow(initialNodes, initialEdges);
    }
  }, [initialNodes, initialEdges]);

  const value: WorkflowState = {
    nodes,
    edges,
    selectedNodeId,
    setNodes,
    setEdges,
    setSelectedNodeId,
    initializeWorkflow,
    resetWorkflow,
  };

  return (
    <WorkflowContext.Provider value={value}>
      {children}
    </WorkflowContext.Provider>
  );
};