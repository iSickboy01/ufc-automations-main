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

  // Data Actions - REPLACED update_database with update_lead_fields
  {
    kind: "update_lead_fields",
    name: "Update Lead Fields",
    description: "Update specific fields in a lead record",
    category: "data",
    icon: "database",
    supportsConditionals: true,
    configSchema: {
      type: "object",
      properties: {
        leadId: { 
          type: "string", 
          title: "Lead ID",
          description: "Use !ref($.event.data.leadId) to reference the lead from the form"
        },
        fields: { 
          type: "array", 
          title: "Fields to Update",
          items: {
            type: "object",
            properties: {
              column: { type: "string", title: "Column Name" },
              value: { type: "string", title: "Value" }
            },
            required: ["column", "value"]
          },
          default: []
        },
        condition: { type: "string", title: "Condition (optional)" }
      },
      required: ["leadId", "fields"]
    }
  },

  // Logic Actions
  {
    kind: "generate_random_number",
    name: "Generate Random Number",
    description: "Generate a random number within specified range",
    category: "logic",
    icon: "hash",
    supportsConditionals: true,
    configSchema: {
      type: "object",
      properties: {
        min: { 
          type: "number", 
          title: "Minimum Value",
          default: 1
        },
        max: { 
          type: "number", 
          title: "Maximum Value",
          default: 100
        },
        prefix: { 
          type: "string", 
          title: "Prefix (optional)",
          description: "Add a prefix to the generated number (e.g., 'EMP-')"
        },
        condition: { type: "string", title: "Condition (optional)" }
      },
      required: ["min", "max"]
    }
  },

  // Custom Logic Actions
  {
    kind: "custom:if",  
    name: "If / Else Branch",
    description: "Branch workflow based on a JSON-Logic condition",
    category: "logic",
    icon: "split",
    supportsConditionals: false,
    configSchema: {
      type: "object",
      properties: {
        condition: {
          type: "object",
          title: "Condition",
          description: "JSON Logic rule. Example: {\"==\": [\"!ref($.event.data.age)\", 18]}"
        }
      },
      required: ["condition"]
    },
    edges: {
      allowAdd: false,
      edges: [
        {
          name: "True",
          conditional: {
            type: "if",
            ref: "!ref($.output.result)"
          }
        },
        {
          name: "False",
          conditional: {
            type: "else",
            ref: "!ref($.output.result)"
          }
        }
      ]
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