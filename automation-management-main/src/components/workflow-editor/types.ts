// types.ts

export type WorkflowAction = {
    id: string;
    kind: string;
    name: string;
    inputs?: Record<string, any>;
  };
  
  export type WorkflowEdge = {
    id?: string;
    from: string;
    to: string;
    conditional?: {
      type: 'if' | 'else' | 'match';
      ref: string;
      value?: any;
    };
  };
  
  export type WorkflowDefinition = {
    actions: WorkflowAction[];
    edges: WorkflowEdge[];
  };
  
  export type Trigger = {
    event: {
      name: string;
    };
  };
  