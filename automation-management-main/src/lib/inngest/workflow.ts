// workflow.ts - Add comprehensive debugging
import { Engine } from "@inngest/workflow-kit";
import { inngest } from "./client";
import { loadWorkflow } from "../loaders/workflow";
import { actionsWithHandlers } from "./workflowActionHandlers";
import { customIfElseAction } from "@/lib/custom-actions/if-else";
import { noopAction } from "@/lib/custom-actions/noop";

const workflowEngine = new Engine({
  actions: [
    ...actionsWithHandlers,
    customIfElseAction,
    noopAction,
  ],
  loader: async (event) => {
    const workflow = await loadWorkflow(event);

    // Debug: Log the loaded workflow structure
    console.log("=== LOADED WORKFLOW DEBUG ===");
    console.log("Event data:", JSON.stringify(event.data, null, 2));
    console.log("Workflow actions:", JSON.stringify(workflow.actions, null, 2));
    console.log("Workflow edges:", JSON.stringify(workflow.edges, null, 2));

    // Check if any actions have built-in edges
    workflow.actions.forEach(action => {
      if (action.kind === "custom:if") {
        console.log(`Action ${action.id} (${action.kind}) has built-in edges:`,
          JSON.stringify(customIfElseAction.edges, null, 2));
      }
    });

    console.log("=== END WORKFLOW DEBUG ===");

    return workflow;
  },
});

export default inngest.createFunction(
  { id: "corporate-forms-workflow" },
  [
    { event: "corporate_wellness_form.submitted" },
    { event: "5days-pass.submitted" },
    { event: "decision_makers_form.submitted" },
    { event: "employee_tag_form.submitted" },
    { event: "employee_info_form.submitted" },
    { event: "recover_employee_key_form.submitted" },
    { event: "new_member_form.submitted" },
  ],
  async ({ event, step }) => {
    console.log("=== WORKFLOW EXECUTION START ===");
    console.log("Event:", event.name);
    console.log("Event data:", JSON.stringify(event.data, null, 2));

    // Add step interceptor to see what's being executed
    const originalRun = step.run.bind(step);
    const debugStep = {
      ...step,
      run: async <TFn extends (...args: any[]) => unknown>(
        idOrOptions: Parameters<typeof step.run>[0],
        fn: TFn,
        ...input: Parameters<TFn>
      ) => {
        console.log(`🔄 Executing step: ${typeof idOrOptions === 'string' ? idOrOptions : (idOrOptions as any).id || 'unknown'}`);
        const result = await originalRun(idOrOptions, fn, ...input);
        console.log(`✅ Step completed with result:`, JSON.stringify(result, null, 2));
        return result;
      }
    };

    await workflowEngine.run({ event, step: debugStep });

    console.log("=== WORKFLOW EXECUTION END ===");
  }
);