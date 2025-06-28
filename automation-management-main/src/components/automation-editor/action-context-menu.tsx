"use client";

import React from "react";
import { EnhancedAction } from "@/lib/inngest/workflowActions";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { PlusIcon } from "lucide-react";

interface ActionContextMenuProps {
  actions: EnhancedAction[];
  onAdd: (action: EnhancedAction) => void;
}

export default function ActionContextMenu({ actions, onAdd }: ActionContextMenuProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="text-gray-600 hover:text-black hover:bg-gray-100 p-1"
        >
          <PlusIcon className="w-4 h-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="right" className="w-64 max-h-80 overflow-y-auto p-2">
        <h4 className="text-sm font-semibold mb-2 text-gray-800">Add Action</h4>
        <div className="space-y-2">
          {actions.map((action) => (
            <button
              key={action.kind}
              onClick={() => onAdd(action)}
              className="w-full text-left p-2 text-sm hover:bg-gray-100 rounded"
            >
              <div className="font-medium">{action.name}</div>
              <div className="text-xs text-gray-500">{action.description}</div>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
