"use client";

import React, { useMemo, useState, useEffect } from "react";
import { useWorkflow } from "@/components/automation-editor/workflow-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";

interface EmailTemplate {
  id: string;
  name: string;
}

export default function NodeConfigSidebar() {
  const {
    nodes,
    edges,
    setNodes,
    setEdges,
    selectedNodeId,
    setSelectedNodeId,
  } = useWorkflow();

  const [emailTemplates, setEmailTemplates] = useState<EmailTemplate[]>([]);
  const [showConfirm, setShowConfirm] = useState(false);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId),
    [nodes, selectedNodeId]
  );

  const isTrigger = selectedNode?.id === "$source" || selectedNode?.data?.isTrigger;

  useEffect(() => {
    const fetchTemplates = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("email_template")
        .select("id, name");
        

      if (!error && data) {
        setEmailTemplates(data);
      }
    };

    fetchTemplates();
  }, []);

  const handleTemplateChange = (templateId: string) => {
    if (!selectedNode) return;

    setNodes((prevNodes) =>
      prevNodes.map((n) =>
        n.id === selectedNode.id
          ? {
              ...n,
              data: {
                ...n.data,
                inputs: {
                  ...n.data.inputs,
                  template: templateId,
                },
              },
            }
          : n
      )
    );
  };

  const handleConfirmDelete = () => {
    if (!selectedNode) return;

    const updatedNodes = nodes.filter((n) => n.id !== selectedNode.id);

    let updatedEdges = edges.filter(
      (e) => e.source !== selectedNode.id && e.target !== selectedNode.id
    );

    // Auto relink
    const incomingEdges = edges.filter((e) => e.target === selectedNode.id);
    const outgoingEdges = edges.filter((e) => e.source === selectedNode.id);

    if (incomingEdges.length > 0 && outgoingEdges.length > 0) {
      const newBridges = incomingEdges.flatMap((inEdge) =>
        outgoingEdges.map((outEdge) => ({
          id: `auto-${inEdge.source}-${outEdge.target}`,
          source: inEdge.source,
          target: outEdge.target,
          type: "default",
        }))
      );
      updatedEdges = [...updatedEdges, ...newBridges];
    }

    setNodes(updatedNodes);
    setEdges(updatedEdges);
    setSelectedNodeId(null);
    setShowConfirm(false);
  };

  if (!selectedNode || isTrigger) return null;

  const inputs = selectedNode.data?.inputs || {};

  return (
    <div className="w-full h-full p-4 border-l bg-white overflow-y-auto">
      <h3 className="text-lg font-semibold mb-4">Selected Action</h3>

      <div className="mb-4">
        <div className="text-sm text-gray-600">ID</div>
        <div className="text-sm font-mono">{selectedNode.id}</div>
      </div>

      <div className="mb-4">
        <div className="text-sm text-gray-600">Kind</div>
        <div className="text-sm font-mono">{selectedNode.data?.kind}</div>
      </div>

      <div className="mb-4">
        <div className="text-sm text-gray-600 mb-1">Inputs</div>

        {/* Template Dropdown for send_email */}
        {selectedNode.data?.kind === "send_email" && (
          <div className="mb-4">
            <label className="block text-sm text-gray-700 mb-1">Template</label>
            <select
              value={inputs.template || ""}
              onChange={(e) => handleTemplateChange(e.target.value)}
              className="w-full border rounded p-2"
            >
              <option value="">Select a template</option>
              {emailTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Display all inputs for debugging */}
        <pre className="text-sm font-mono bg-gray-100 p-2 rounded overflow-x-auto">
          {JSON.stringify(inputs, null, 2)}
        </pre>
      </div>

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogTrigger asChild>
          <Button className="bg-red-600 text-white hover:bg-red-700">
            Delete Action
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Delete this action?</DialogTitle>
          <DialogDescription>
            This will remove the action and its {edges.length} connected edges. Paths will be automatically reconnected.
          </DialogDescription>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>
              Cancel
            </Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={handleConfirmDelete}
            >
              Confirm Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
