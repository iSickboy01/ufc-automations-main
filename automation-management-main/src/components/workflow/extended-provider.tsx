"use client";
import { Provider } from "@inngest/workflow-kit/ui";
import { ReactNode } from "react";

interface ExtendedProviderProps {
  workflow: any;
  trigger: any;
  availableActions: any[];
  onChange: (updated: any) => void;
  children: ReactNode;
  enableConditionals?: boolean;
  customValidation?: (workflow: any) => boolean;
  onNodeClick?: (node: any) => void; 
}

export const ExtendedProvider = ({ 
  enableConditionals = true,
  customValidation,
  ...props 
}: ExtendedProviderProps) => {
  const handleWorkflowChange = (updated: any) => {
    if (customValidation && !customValidation(updated)) {
      console.warn("Workflow validation failed");
      return;
    }
    
    if (enableConditionals) {
      updated = processConditionals(updated);
    }
    
    props.onChange(updated);
  };

  return (
    <Provider 
      {...props} 
      onChange={handleWorkflowChange}
      
    />
  );
};

const processConditionals = (workflow: any) => {
  // Add your conditional logic processing here
  return workflow;
};