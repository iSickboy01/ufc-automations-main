import { apply } from "json-logic-js";
import { Type } from "@sinclair/typebox";
import type { EngineAction } from "@inngest/workflow-kit";

export const customIfElseAction: EngineAction = {
  kind: "custom:if",
  name: "Custom If / Else",
  description: "Branch logic with If / Else conditions",
  handler: async ({ workflowAction, step, event, state }) => {
    const stepId = `if-else-${workflowAction.id}`;
    
    return await step.run(stepId, async () => {
        const condition = workflowAction.inputs?.condition;
        let result = true;
        
        if (condition) {
          try {
            // Note: The condition should already be interpolated by the workflow engine
            // before reaching this handler, so we don't need to handle refs here
            result = apply(condition, {});
          } catch (error) {
            console.error("Error evaluating condition:", error);
            result = false;
          }
        }
        
        console.log("🎯 If/Else DEBUG:", { 
          condition, 
          result, 
          actionId: workflowAction.id,
          stepId,
          fullStepResult: { result }
        });
        
        return { result };
    });
  },
  inputs: {
    condition: {
      type: Type.Object({}, {
        title: "Condition",
        description: "JSON-Logic condition to evaluate",
        examples: [
          { "==": [1, 1] },
          { "==": ["!ref($.event.data.age)", 18] },
          {
            and: [
              { "==": ["!ref($.event.data.age)", 18] },
              { "==": ["!ref($.event.data.city)", "Lagos"] }
            ]
          }
        ]
      }),
    },
  },
  outputs: {
    result: {
      type: Type.Boolean({
        title: "Result",
        description: "Condition result",
      }),
    },
  },
  edges: {
    allowAdd: false,
    edges: [
      {
        name: "True",
        conditional: { 
          type: "if", 
          // This should match the pattern used in the builtin version
          ref: "!ref($.output.result)" 
        },
      },
      {
        name: "False",
        conditional: { 
          type: "else", 
          ref: "!ref($.output.result)"
        },
      },
    ],
  },
};