"use client";
import { useReactFlow } from "@xyflow/react";
import { useEffect } from "react";
import { ExtendedProvider } from "@/components/workflow/extended-provider";
import { Editor, Provider, Sidebar } from "@inngest/workflow-kit/ui";
import { SaveIcon, Play, Pause, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState, useMemo } from "react";
import { validateActionConfig } from "@/lib/inngest/workflowActions";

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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { updateWorkflow } from "@/app/actions";
import { actions, getActionsByCategory } from "@/lib/inngest/workflowActions";

import "@inngest/workflow-kit/ui/ui.css";
import "@xyflow/react/dist/style.css";

interface EnhancedAutomationEditorProps {
  workflow: Workflow;
  onTest?: () => void;
  onDeploy?: () => void;
}

export const EnhancedAutomationEditor = ({ 
  workflow, 
  onTest, 
  onDeploy 
}: EnhancedAutomationEditorProps) => {
  const router = useRouter();
  const [selectedActionConfig, setSelectedActionConfig] = useState<Record<string, any>>({});
  const [workflowDraft, updateWorkflowDraft] = useState<typeof workflow>(workflow);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [selectedAction, setSelectedAction] = useState<any>(null);
  const [selectedTab, setSelectedTab] = useState("actions");


  const onSaveWorkflow = useCallback(async () => {
    await updateWorkflow(workflowDraft);
    router.push("/dashboard/automation");
  }, [router, workflowDraft]);

  const onTestWorkflow = useCallback(async () => {
    if (onTest) {
      onTest();
    }
  }, [onTest]);

  // Create a stable key that changes when the workflow structure changes
  const providerKey = useMemo(() => {
    return `${workflowDraft?.id}-${JSON.stringify(workflowDraft?.workflow)}`;
  }, [workflowDraft?.id, workflowDraft?.workflow]);

  // Enhanced workflow processing with conditional support
  const processedWorkflow = useMemo(() => {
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

    // Enhanced action processing with conditional support
    if (Array.isArray(processed.actions)) {
      processed.actions = processed.actions.map((action: any, index: number) => {
        const enhancedAction = {
          ...action,
          id: action.id || `action-${index}-${Date.now()}`,
        };

        // Add conditional styling for conditional actions
        if (action.kind === "conditional") {
          enhancedAction.style = {
            ...enhancedAction.style,
            border: "2px solid #8b5cf6",
            borderRadius: "8px",
          };
        }

        return enhancedAction;
      });
    }

    if (Array.isArray(processed.edges)) {
      processed.edges = processed.edges.map((edge: any, index: number) => ({
        ...edge,
        id: edge.id || `edge-${index}-${Date.now()}`,
        // Add conditional edge styling
        style: edge.condition ? {
          ...edge.style,
          stroke: "#8b5cf6",
          strokeDasharray: "5,5",
        } : edge.style,
      }));
    }

    return processed;
  }, [workflowDraft?.workflow, workflowDraft?.trigger]);

  const handleWorkflowChange = useCallback((updated: any) => {
    // Enhanced change handling with validation
    const isValid = validateWorkflow(updated);
    
    if (!isValid) {
      console.warn("Workflow validation failed");
      // You could show a toast notification here
      return;
    }

    updateWorkflowDraft({
      ...workflowDraft,
      workflow: updated,
    });
  }, [workflowDraft]);

  const validateWorkflow = (workflow: any) => {
    // Add your validation logic here
    // Check for circular dependencies, required fields, etc.
    return true;
  };

  const categorizedActions = useMemo(() => {
    const categories = ['communication', 'data', 'logic', 'integration'];
    return categories.reduce((acc, category) => {
      acc[category] = getActionsByCategory(category);
      return acc;
    }, {} as Record<string, any[]>);
  }, []);

  return (
    <div className="h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Automation Editor</h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setIsPreviewMode(!isPreviewMode)}
          >
            {isPreviewMode ? <Play className="mr-2 h-4 w-4" /> : <Pause className="mr-2 h-4 w-4" />}
            {isPreviewMode ? "Edit" : "Preview"}
          </Button>
          <Button
            variant="outline"
            onClick={onTestWorkflow}
            disabled={!onTest}
          >
            <Play className="mr-2 h-4 w-4" /> Test
          </Button>
          <Button
            onClick={onSaveWorkflow}
            className="bg-blue-600 text-white hover:bg-blue-700"
          >
            <SaveIcon className="mr-2 h-4 w-4" /> Save changes
          </Button>
        </div>
      </div>

      <Card className="flex-1 flex flex-col">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{workflow.name}</CardTitle>
              <CardDescription>{workflow.description}</CardDescription>
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Settings className="h-4 w-4 mr-2" />
                  Settings
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Workflow Settings</DialogTitle>
                  <DialogDescription>
                    Configure advanced workflow settings
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Retry Policy</label>
                    <select className="w-full mt-1 p-2 border rounded">
                      <option>No Retry</option>
                      <option>Retry 3 times</option>
                      <option>Retry 5 times</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Timeout (seconds)</label>
                    <input type="number" className="w-full mt-1 p-2 border rounded" defaultValue="30" />
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col p-0">
          <div className="flex-1 flex">
            <div className="flex-1">
              <div className="h-full">
              <ExtendedProvider
                    key={providerKey}
                    workflow={processedWorkflow}
                    trigger={{
                        event: { name: workflowDraft.trigger },
                    }}
                    availableActions={actions}
                    onChange={handleWorkflowChange}
                    enableConditionals={true}
                    onNodeClick={(node: any) => {
                        const found = processedWorkflow.actions.find((a: any) => a.id === node.id);
                        if (found) {
                        setSelectedAction(found);
                        setSelectedTab("properties");
                        }
                    }}
                    >

                  <Editor>
                    <div className="flex h-full">
                      <div className="flex-1">
                        {/* Main editor area */}
                      </div>
                      <div className="w-80 border-l bg-gray-50">
                      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="h-full">
                          <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="actions">Actions</TabsTrigger>
                            <TabsTrigger value="properties">Properties</TabsTrigger>
                            <TabsTrigger value="history">History</TabsTrigger>
                          </TabsList>
                          
                          <TabsContent value="actions" className="mt-0 h-full overflow-y-auto">
                            <div className="p-4 space-y-4">
                              {Object.entries(categorizedActions).map(([category, categoryActions]) => (
                                <div key={category}>
                                  <h3 className="font-semibold text-sm uppercase tracking-wide text-gray-600 mb-2">
                                    {category}
                                  </h3>
                                  <div className="space-y-2">
                                    {categoryActions.map((action) => (
                                     <div
                                        key={action.kind}
                                        className={`p-3 border rounded-lg cursor-pointer ${
                                        selectedAction?.kind === action.kind
                                            ? "bg-blue-50 border-blue-500"
                                            : "hover:bg-gray-50"
                                        }`}
                                        onClick={() => {
                                            setSelectedAction(action);
                                            setSelectedTab("properties");
                                          }}                                          
                                    >
                                   
                                        <div className="font-medium text-sm">{action.name}</div>
                                        <div className="text-xs text-gray-500 mt-1">
                                          {action.description}
                                        </div>
                                        {action.supportsConditionals && (
                                          <div className="mt-2">
                                            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                                              Conditional
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </TabsContent>
                          
                          <TabsContent value="properties" className="mt-0 h-full overflow-y-auto">
                            <div className="p-4">
                                {selectedAction ? (
                                <div>
                                    <h3 className="font-semibold mb-3">{selectedAction.name}</h3>
                                    <div className="space-y-3">
                                    {selectedAction.configSchema?.properties &&
                                        Object.entries(selectedAction.configSchema.properties).map(
                                        ([key, schema]: [string, any]) => (
                                            <div key={key}>
                                            <label className="block text-sm font-medium mb-1">
                                                {schema.title || key}
                                            </label>

                                            {schema.enum ? (
                                                <select
                                                className="w-full p-2 border rounded text-sm"
                                                value={selectedActionConfig[key] ?? ""}
                                                onChange={(e) =>
                                                    setSelectedActionConfig((prev) => ({
                                                    ...prev,
                                                    [key]: e.target.value,
                                                    }))
                                                }
                                                >
                                                {schema.enum.map((option: string) => (
                                                    <option key={option} value={option}>
                                                    {option}
                                                    </option>
                                                ))}
                                                </select>
                                            ) : schema.type === "object" ? (
                                                <textarea
                                                className="w-full p-2 border rounded text-sm"
                                                rows={3}
                                                placeholder="Enter JSON..."
                                                value={selectedActionConfig[key] ?? ""}
                                                onChange={(e) =>
                                                    setSelectedActionConfig((prev) => ({
                                                    ...prev,
                                                    [key]: e.target.value,
                                                    }))
                                                }
                                                />
                                            ) : (
                                                <input
                                                type={schema.type === "number" ? "number" : "text"}
                                                className="w-full p-2 border rounded text-sm"
                                                placeholder={schema.description || `Enter ${key}...`}
                                                value={selectedActionConfig[key] ?? ""}
                                                onChange={(e) =>
                                                    setSelectedActionConfig((prev) => ({
                                                    ...prev,
                                                    [key]:
                                                        schema.type === "number"
                                                        ? Number(e.target.value)
                                                        : e.target.value,
                                                    }))
                                                }
                                                />
                                            )}
                                            </div>
                                        )
                                        )}

                                    {/* Add Button */}
                                    <Button
                                        className="mt-4 w-full bg-blue-600 text-white hover:bg-blue-700"
                                        onClick={() => {
                                        if (!selectedAction) return;

                                        // Validation before adding
                                        const isValid = validateActionConfig(
                                            selectedAction,
                                            selectedActionConfig
                                        );
                                        if (!isValid) {
                                            alert("Please fill in all required fields.");
                                            return;
                                        }

                                        const newAction = {
                                            ...selectedAction,
                                            id: `action-${Date.now()}`,
                                            config: selectedActionConfig,
                                            position: {
                                              x: 200, 
                                              y:
                                                (processedWorkflow.actions?.length || 0) * 120 + 200, 
                                            },
                                          };
                                          

                                        const updatedWorkflow = {
                                            ...processedWorkflow,
                                            actions: [...(processedWorkflow.actions || []), newAction],
                                        };

                                        handleWorkflowChange(updatedWorkflow);
                                        setSelectedAction(null);
                                        setSelectedActionConfig({});
                                        }}
                                    >
                                        ➕ Add to Workflow
                                    </Button>
                                    </div>
                                </div>
                                ) : (
                                <div className="text-sm text-gray-500">
                                    Select an action to view its properties
                                </div>
                                )}
                            </div>
                            </TabsContent>

                          
                          <TabsContent value="history" className="mt-0 h-full overflow-y-auto">
                            <div className="p-4">
                              <div className="text-sm text-gray-500">
                                Workflow execution history will appear here
                              </div>
                            </div>
                          </TabsContent>
                        </Tabs>
                      </div>
                    </div>
                  </Editor>
                  </ExtendedProvider>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};