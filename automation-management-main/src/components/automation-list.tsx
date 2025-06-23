"use client";
/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
import useSWR from "swr";
import Link from "next/link";
import { EditIcon, Plus, Trash2 } from "lucide-react";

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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { toggleWorkflow } from "@/app/actions";
import { fetcher } from "@/lib/utils";
import { CreateWorkflowDialog } from "@/components/automation/create-workflow-dialog";
import { DeleteWorkflowDialog } from "@/components/automation/delete-workflow-dialog"; 

export const AutomationList = () => {
  const { data, mutate } = useSWR<{ workflows: Workflow[] }>(
    "/api/workflows",
    fetcher,
    { refreshInterval: 500 }
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Automations</h2>
        <CreateWorkflowDialog onSuccess={() => mutate()}>
          <Button className="bg-blue-600 text-white hover:bg-blue-700">
            <Plus className="mr-2 h-4 w-4" />
            Create New Workflow
          </Button>
        </CreateWorkflowDialog>
      </div>
      <div className="grid gap-6">
        {(data?.workflows || []).map((workflow) => {
          const actions: any[] = (workflow.workflow as any)?.actions || [];
          return (
            <Card key={workflow.id}>
              <CardHeader>
                <CardTitle>{workflow.name}</CardTitle>
                <CardDescription>{workflow.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center text-sm text-muted-foreground">
                  {actions.length
                    ? actions.map(({ name, kind }) => name || kind).join(", ")
                    : "No actions"}
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <div className="flex items-center space-x-2">
                  <Switch
                    id={`workflow-${workflow.id}`}
                    checked={workflow.enabled!}
                    onCheckedChange={() =>
                      toggleWorkflow(workflow.id, !workflow.enabled)
                    }
                  />
                  <Label htmlFor={`workflow-${workflow.id}`}>
                    {workflow.enabled ? "Active" : "Inactive"}
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/dashboard/automation/${workflow.id}`}>
                      <EditIcon className="mr-2 h-4 w-4" /> Configure
                    </Link>
                  </Button>
                  <DeleteWorkflowDialog workflowId={workflow.id} onSuccess={mutate}>
                    <Button
                      size="sm"
                      className="bg-red-600 text-white hover:bg-red-700 border-none"
                    >
                      <Trash2 className="mr-2 h-4 w-4" /> Delete
                    </Button>
                  </DeleteWorkflowDialog>
                </div>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
};