// components/ActionSidebar.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useWorkflow } from "@/components/automation-editor/workflow-provider";
import type { EnhancedAction } from "@/lib/inngest/workflowActions";
import { nanoid } from "nanoid";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

interface EmailTemplate {
  id: string;
  name: string;
}

interface ActionSidebarProps {
  actions: EnhancedAction[];
}

export default function ActionSidebar({ actions }: ActionSidebarProps) {
  const { setNodes, nodes, setEdges } = useWorkflow();
  const [selectedAction, setSelectedAction] = useState<EnhancedAction | null>(null);
  const [formState, setFormState] = useState<Record<string, any>>({});
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);

  // Fetch email templates once
  useEffect(() => {
    const fetchTemplates = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("email_template")
        .select("id, name"); // No filter needed

      if (!error && data) setTemplates(data);
    };

    fetchTemplates();
  }, []);

  const handleSelectAction = (action: EnhancedAction) => {
    setSelectedAction(action);
    setFormState({}); // reset

    // Pre-select template if we have templates and it's email action
    if (action.kind === "send_email" && templates.length > 0) {
      setFormState({ template: templates[0].id });
    }
  };

  const handleInputChange = (key: string, value: any) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddToWorkflow = () => {
    if (!selectedAction) return;

    const id = nanoid();
    const newNode = {
      id,
      type: "default",
      position: { x: 250, y: (nodes.length + 1) * 100 },
      data: {
        label: selectedAction.name,
        kind: selectedAction.kind,
        inputs: formState,
      },
    };

    setNodes((prev) => [...prev, newNode]);

    // auto-link to last node or trigger
    const lastNode = [...nodes].reverse().find((n) => n.id !== "$source");
    const isIfElse = selectedAction.kind === "custom:if"; // Add other logic later if needed

    const edge = {
      id: `edge-${lastNode?.id || "source"}-${id}`,
      source: lastNode?.id || "$source",
      target: id,
      type: "default",
      ...(isIfElse && {
        data: {
          conditional: {
            type: "if",
            ref: "!ref($.output.result)", // You could make this dynamic later
          },
        },
        label: "if",
      }),
    };
    
    setEdges((prev) => [...prev, edge]);

    // reset
    setSelectedAction(null);
    setFormState({});
  };

  return (
    <div className="w-80 p-4 border-l bg-gray-50 h-full overflow-y-auto">
      {!selectedAction ? (
        <div className="space-y-3">
          <h3 className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2">
            Available Actions
          </h3>
          {actions.map((action) => (
            <div
              key={action.kind}
              className="border p-3 rounded hover:bg-gray-100 cursor-pointer"
              onClick={() => handleSelectAction(action)}
            >
              <div className="text-sm font-medium">{action.name}</div>
              <div className="text-xs text-gray-500">{action.description}</div>
            </div>
          ))}
        </div>
      ) : (
        <div>
          <h3 className="font-medium mb-3">{selectedAction.name}</h3>
          <div className="space-y-4">
            {selectedAction.configSchema?.properties &&
              Object.entries(selectedAction.configSchema.properties).map(([key, schemaObj]) => {
                const schema = schemaObj as {
                  title?: string;
                  type?: string;
                  enum?: string[];
                  description?: string;
                };

                // Custom template dropdown
                if (selectedAction.kind === "send_email" && key === "template") {
                  return (
                    <div key={key}>
                      <label className="text-sm font-medium mb-1 block">Template</label>
                      <select
                        className="w-full border p-2 rounded text-sm"
                        value={formState.template || ""}
                        onChange={(e) => handleInputChange("template", e.target.value)}
                      >
                        {templates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                // Default inputs
                if (schema.enum) {
                  return (
                    <div key={key}>
                      <label className="text-sm font-medium mb-1 block">{schema.title || key}</label>
                      <select
                        className="w-full border p-2 rounded text-sm"
                        onChange={(e) => handleInputChange(key, e.target.value)}
                        value={formState[key] || ""}
                      >
                        {schema.enum.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                }

                if (schema.type === "object") {
                  return (
                    <textarea
                      key={key}
                      className="w-full border p-2 rounded text-sm"
                      placeholder="Enter JSON..."
                      onChange={(e) => handleInputChange(key, e.target.value)}
                      value={formState[key] || ""}
                    />
                  );
                }

                return (
                  <input
                    key={key}
                    type={schema.type === "number" ? "number" : "text"}
                    className="w-full border p-2 rounded text-sm"
                    placeholder={schema.description || `Enter ${key}`}
                    onChange={(e) => handleInputChange(key, e.target.value)}
                    value={formState[key] || ""}
                  />
                );
              })}
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={handleAddToWorkflow} className="bg-blue-600 text-white">
              Add to Workflow
            </Button>
            <Button variant="outline" onClick={() => setSelectedAction(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
