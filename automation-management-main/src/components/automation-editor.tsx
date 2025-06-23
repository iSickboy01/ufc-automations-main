"use client";
import { Editor, Provider, Sidebar } from "@inngest/workflow-kit/ui";
import { SaveIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState, useMemo } from "react";

import { type Workflow } from "@/lib/supabase/types";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { updateWorkflow } from "@/app/actions";
import { actions } from "@/lib/inngest/workflowActions";

import "@inngest/workflow-kit/ui/ui.css";
import "@xyflow/react/dist/style.css";

export const AutomationEditor = ({ workflow }: { workflow: Workflow }) => {
  const router = useRouter();
  const [workflowDraft, updateWorkflowDraft] =
    useState<typeof workflow>(workflow);

  const onSaveWorkflow = useCallback(async () => {
    await updateWorkflow(workflowDraft);
    router.push("/dashboard/automation");
  }, [router, workflowDraft]);

  // Create a stable key that changes when the workflow structure changes
  const providerKey = useMemo(() => {
    return `${workflowDraft?.id}-${JSON.stringify(workflowDraft?.workflow)}`;
  }, [workflowDraft?.id, workflowDraft?.workflow]);

  // Ensure workflow actions and edges have proper IDs for keys
  const processedWorkflow = useMemo(() => {
    // Fallback to a minimal valid workflow structure if missing
    if (!workflowDraft?.workflow) {
      return {
        actions: [],
        edges: [],
        trigger: {
          event: {
            name: workflowDraft.trigger || "",
          },
        },
      };
    }

    const processed = { ...(workflowDraft.workflow as any) };

    if (!processed.actions) processed.actions = [];
    if (!processed.edges) processed.edges = [];
    if (!("trigger" in processed) || !processed.trigger) {
      processed.trigger = {
        event: {
          name: workflowDraft.trigger || "",
        },
      };
    }

    // Ensure each action and edge has an id
    if (Array.isArray(processed.actions)) {
      processed.actions = processed.actions.map((action: any, index: number) => ({
        ...action,
        id: action.id || `action-${index}-${Date.now()}`,
      }));
    }
    if (Array.isArray(processed.edges)) {
      processed.edges = processed.edges.map((edge: any, index: number) => ({
        ...edge,
        id: edge.id || `edge-${index}-${Date.now()}`,
      }));
    }

    return processed;
  }, [workflowDraft?.workflow, workflowDraft?.trigger]);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Automation Editor</h2>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{workflow.name}</CardTitle>
              <CardDescription>{workflow.description}</CardDescription>
            </div>
            <Button
              onClick={onSaveWorkflow}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              <SaveIcon className="mr-2 h-4 w-4" /> Save changes
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-svh max-h-[500px]">
            <Provider
              key={providerKey}
              workflow={processedWorkflow}
              trigger={{
                event: {
                  name: workflowDraft.trigger,
                },
              }}
              availableActions={actions}
              onChange={(updated) => {
                updateWorkflowDraft({
                  ...workflowDraft,
                  workflow: updated,
                });
              }}
            >
              <Editor>
                <Sidebar position="right" />
              </Editor>
            </Provider>
          </div>
          <CardFooter className="flex justify-end align-bottom gap-4"></CardFooter>
        </CardContent>
      </Card>
    </div>
  );
};