import { Type } from "@sinclair/typebox";
import type { EngineAction } from "@inngest/workflow-kit";

export const noopAction: EngineAction = {
  kind: "noop",
  name: "No Operation",
  description: "This action does nothing and is used for routing purposes.",
  handler: async ({ step }) => {
    return await step.run("noop", async () => {
      return { result: "noop" };
    });
  },
  inputs: {},
  outputs: {
    result: {
      type: Type.String(),
      description: "Always returns 'noop'",
    },
  },
};
