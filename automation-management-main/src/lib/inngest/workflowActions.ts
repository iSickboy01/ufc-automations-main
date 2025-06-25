import { type PublicEngineAction } from "@inngest/workflow-kit";

// Extended action type with conditional support
export interface EnhancedAction extends PublicEngineAction {
  category?: 'communication' | 'data' | 'logic' | 'integration';
  icon?: string;
  configSchema?: any; // JSON schema for action configuration
  supportsConditionals?: boolean;
}

export const actions: EnhancedAction[] = [
  // Communication Actions
  {
    kind: "send_email",
    name: "Send an Email",
    description: "Send Email from template",
    category: "communication",
    icon: "mail",
    supportsConditionals: true,
    configSchema: {
      type: "object",
      properties: {
        to: { type: "string", title: "To Email" },
        subject: { type: "string", title: "Subject" },
        template: { type: "string", title: "Template ID" },
        condition: { type: "string", title: "Condition (optional)" }
      },
      required: ["to", "subject", "template"]
    }
  },
  {
    kind: "send_sms",
    name: "Send an SMS",
    description: "Send SMS from template",
    category: "communication",
    icon: "message-square",
    supportsConditionals: true,
    configSchema: {
      type: "object",
      properties: {
        to: { type: "string", title: "Phone Number" },
        message: { type: "string", title: "Message" },
        condition: { type: "string", title: "Condition (optional)" }
      },
      required: ["to", "message"]
    }
  },

  // Integration Actions
  {
    kind: "call_webhook",
    name: "Call a Webhook",
    description: "Call a webhook with JSON payload",
    category: "integration",
    icon: "webhook",
    supportsConditionals: true,
    configSchema: {
      type: "object",
      properties: {
        url: { type: "string", title: "Webhook URL" },
        method: { 
          type: "string", 
          title: "HTTP Method",
          enum: ["GET", "POST", "PUT", "DELETE"],
          default: "POST"
        },
        payload: { type: "object", title: "Payload" },
        condition: { type: "string", title: "Condition (optional)" }
      },
      required: ["url"]
    }
  },

  // Data Actions
  {
    kind: "update_database",
    name: "Update Database",
    description: "Update a record in the database",
    category: "data",
    icon: "database",
    supportsConditionals: true,
    configSchema: {
      type: "object",
      properties: {
        table: { type: "string", title: "Table Name" },
        recordId: { type: "string", title: "Record ID" },
        data: { type: "object", title: "Data to Update" },
        condition: { type: "string", title: "Condition (optional)" }
      },
      required: ["table", "recordId", "data"]
    }
  },

  // Logic Actions
  {
    kind: "conditional",
    name: "If/Then/Else",
    description: "Execute actions based on conditions",
    category: "logic",
    icon: "split",
    supportsConditionals: false, // This IS the conditional
    configSchema: {
      type: "object",
      properties: {
        condition: { 
          type: "string", 
          title: "Condition",
          description: "JavaScript expression that evaluates to true/false"
        },
        operator: {
          type: "string",
          enum: ["equals", "not_equals", "greater_than", "less_than", "contains", "starts_with", "custom"],
          title: "Operator"
        },
        value: { type: "string", title: "Value to Compare" },
        field: { type: "string", title: "Field to Check" }
      },
      required: ["condition"]
    }
  },
  {
    kind: "delay",
    name: "Wait/Delay",
    description: "Wait for a specified amount of time",
    category: "logic",
    icon: "clock",
    supportsConditionals: true,
    configSchema: {
      type: "object",
      properties: {
        duration: { type: "number", title: "Duration" },
        unit: { 
          type: "string", 
          enum: ["seconds", "minutes", "hours", "days"],
          title: "Time Unit",
          default: "minutes"
        },
        condition: { type: "string", title: "Condition (optional)" }
      },
      required: ["duration", "unit"]
    }
  },
  {
    kind: "loop",
    name: "Loop/Repeat",
    description: "Repeat actions for each item in a list",
    category: "logic",
    icon: "repeat",
    supportsConditionals: true,
    configSchema: {
      type: "object",
      properties: {
        items: { type: "string", title: "Items to Loop Over" },
        maxIterations: { type: "number", title: "Max Iterations", default: 100 },
        condition: { type: "string", title: "Continue Condition" }
      },
      required: ["items"]
    }
  },

  // Advanced Actions
  {
    kind: "transform_data",
    name: "Transform Data",
    description: "Transform data using JavaScript",
    category: "data",
    icon: "shuffle",
    supportsConditionals: true,
    configSchema: {
      type: "object",
      properties: {
        script: { 
          type: "string", 
          title: "JavaScript Code",
          description: "JavaScript code to transform the data"
        },
        inputData: { type: "string", title: "Input Data Path" },
        outputPath: { type: "string", title: "Output Path" },
        condition: { type: "string", title: "Condition (optional)" }
      },
      required: ["script"]
    }
  }
];

// Helper function to get actions by category
export const getActionsByCategory = (category: string) => {
  return actions.filter(action => action.category === category);
};

// Helper function to get conditional actions
export const getConditionalActions = () => {
  return actions.filter(action => action.supportsConditionals);
};

// Helper function to validate action configuration
export const validateActionConfig = (action: EnhancedAction, config: any) => {
  if (!action.configSchema) return true;
  
  // Basic validation - you'd want to use a proper JSON schema validator
  const required = action.configSchema.required || [];
  return required.every((field: string) => config[field] !== undefined);
};