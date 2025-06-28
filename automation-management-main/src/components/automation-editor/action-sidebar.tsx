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
  const { setNodes, nodes, setEdges, edges } = useWorkflow();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);

  // Fetch email templates once
  useEffect(() => {
    const fetchTemplates = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("email_template")
        .select("id, name");

      if (!error && data) setTemplates(data);
    };

    fetchTemplates();
  }, []);

  const onDragStart = (event: React.DragEvent, action: EnhancedAction) => {
    // Set default inputs based on action type
    let defaultInputs: Record<string, any> = {};

    if (action.kind === "send_email" && templates.length > 0) {
      defaultInputs.template = templates[0].id;
    }

    if (action.kind === "custom:if") {
      defaultInputs.condition = { "==": [1, 1] };
    }

    const dragData = {
      action,
      defaultInputs
    };

    event.dataTransfer.setData("application/reactflow", JSON.stringify(dragData));
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <div className="w-80 p-4 border-l bg-gray-50 h-full overflow-y-auto">
      <div className="space-y-3">
        <h3 className="text-xs uppercase tracking-wider text-gray-500 font-semibold mb-2">
          Available Actions
        </h3>
        <div className="text-xs text-gray-600 mb-4">
          Drag actions to the canvas to add them to your workflow
        </div>
        {actions.map((action) => (
          <div
            key={action.kind}
            className="border p-3 rounded hover:bg-gray-100 cursor-grab active:cursor-grabbing bg-white shadow-sm"
            draggable
            onDragStart={(event) => onDragStart(event, action)}
          >
            <div className="text-sm font-medium">{action.name}</div>
            <div className="text-xs text-gray-500">{action.description}</div>
            <div className="text-xs text-blue-600 mt-1">Drag to canvas</div>
          </div>
        ))}
      </div>
    </div>
  );
}