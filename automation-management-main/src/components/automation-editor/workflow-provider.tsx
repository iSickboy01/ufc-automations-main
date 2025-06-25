// components/editor/WorkflowProvider.tsx
"use client";
import React, { createContext, useContext, useState, ReactNode } from "react";
import type { Node, Edge } from "reactflow";

export interface WorkflowState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;
  setNodes: React.Dispatch<React.SetStateAction<Node[]>>;
  setEdges: React.Dispatch<React.SetStateAction<Edge[]>>;
  setSelectedNodeId: (id: string | null) => void;
}

const WorkflowContext = createContext<WorkflowState | null>(null);

export const useWorkflow = () => {
  const context = useContext(WorkflowContext);
  if (!context) throw new Error("useWorkflow must be used inside WorkflowProvider");
  return context;
};

// Alias for clarity when accessing full workflow state (recommended for saving)
export const useWorkflowState = useWorkflow;

export const WorkflowProvider = ({ children }: { children: ReactNode }) => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  return (
    <WorkflowContext.Provider
      value={{
        nodes,
        edges,
        selectedNodeId,
        setNodes,
        setEdges,
        setSelectedNodeId,
      }}
    >
      {children}
    </WorkflowContext.Provider>
  );
};
