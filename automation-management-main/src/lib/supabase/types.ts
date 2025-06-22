import { type Workflow as InngestWorkflow } from "@inngest/workflow-kit";
import { Database as SourceDatabase } from "./database.types";

// Typing `workflows.workflow` Json field to be properly typed as InngestWorkflow
export type Database = {
  public: {
    Tables: {
      workflows: Omit<SourceDatabase["public"]["Tables"]["workflows"], "Row"> & {
        Row: Omit<SourceDatabase["public"]["Tables"]["workflows"]["Row"], "workflow"> & {
          workflow: InngestWorkflow;
        };
      };
    };
    Views: SourceDatabase["public"]["Views"];
    Functions: SourceDatabase["public"]["Functions"];
    Enums: SourceDatabase["public"]["Enums"];
    CompositeTypes: SourceDatabase["public"]["CompositeTypes"];
  };
};

export type Workflow = Database["public"]["Tables"]["workflows"]["Row"];
export type WorkflowInsert = Database["public"]["Tables"]["workflows"]["Insert"];
export type WorkflowUpdate = Database["public"]["Tables"]["workflows"]["Update"];
