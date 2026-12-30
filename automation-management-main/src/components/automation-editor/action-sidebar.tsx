// components/ActionSidebar.tsx
"use client";

import React, { useState, useEffect } from "react";
import { useWorkflow } from "@/components/automation-editor/workflow-provider";
import type { EnhancedAction } from "@/lib/inngest/workflowActions";
import { nanoid } from "nanoid";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { Mail, MessageSquare, Clock, Code2, Database, Zap } from "lucide-react";

interface EmailTemplate {
  id: string;
  name: string;
}

interface ActionSidebarProps {
  actions: EnhancedAction[];
}

// Icon mapping by action kind
const ACTION_ICONS: Record<string, React.ReactNode> = {
  send_email: <Mail className="inline-block mr-2 w-4 h-4 text-blue-500" />,
  send_sms: <MessageSquare className="inline-block mr-2 w-4 h-4 text-green-500" />,
  delay: <Clock className="inline-block mr-2 w-4 h-4 text-yellow-500" />,
  transform_data: <Code2 className="inline-block mr-2 w-4 h-4 text-purple-500" />,
  update_lead_fields: <Database className="inline-block mr-2 w-4 h-4 text-orange-500" />,
  "custom:if": <Zap className="inline-block mr-2 w-4 h-4 text-pink-500" />,
};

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
    const defaultInputs: Record<string, any> = {};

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
            className="border p-3 rounded hover:bg-gray-100 cursor-grab active:cursor-grabbing bg-white shadow-sm flex items-center gap-2"
            draggable
            onDragStart={(event) => onDragStart(event, action)}
          >
            <span>
              {ACTION_ICONS[action.kind] || <Zap className="inline-block mr-2 w-4 h-4" />}
            </span>
            <div>
              <div className="text-sm font-medium">{action.name}</div>
              <div className="text-xs text-gray-500">{action.description}</div>
              <div className="text-xs text-blue-600 mt-1">Drag to canvas</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
