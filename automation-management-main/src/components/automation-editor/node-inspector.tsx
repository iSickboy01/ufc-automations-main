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
import { MarkerType } from "reactflow";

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
  const isBranchNode = selectedNode?.data?.isBranch;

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

  const handleInputChange = (key: string, value: any) => {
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
                  [key]: value,
                },
              },
            }
          : n
      )
    );
  };

  const handleConditionChange = (operator: string, leftValue: any, rightValue: any) => {
    const condition = { [operator]: [leftValue, rightValue] };
    handleInputChange("condition", condition);
  };

  const handleConfirmDelete = () => {
    if (!selectedNode) return;

    // Special handling for If/Else nodes - remove associated branch nodes
    let updatedNodes = nodes.filter((n) => n.id !== selectedNode.id);
    let updatedEdges = edges.filter(
      (e) => e.source !== selectedNode.id && e.target !== selectedNode.id
    );

    // If deleting an If/Else node, also remove its branch nodes
    if (selectedNode.data?.kind === "custom:if") {
      const branchNodes = nodes.filter(n => 
        n.data?.isBranch && edges.some(e => e.source === selectedNode.id && e.target === n.id)
      );
      
      const branchNodeIds = branchNodes.map(n => n.id);
      updatedNodes = updatedNodes.filter(n => !branchNodeIds.includes(n.id));
      updatedEdges = updatedEdges.filter(e => 
        !branchNodeIds.includes(e.source) && !branchNodeIds.includes(e.target)
      );
    }

    // If deleting a branch node, don't auto-relink (branches are special)
    if (!selectedNode.data?.isBranch) {
      // Auto relink for regular nodes
      const incomingEdges = edges.filter((e) => e.target === selectedNode.id);
      const outgoingEdges = edges.filter((e) => e.source === selectedNode.id);

      if (incomingEdges.length > 0 && outgoingEdges.length > 0) {
        const newBridges = incomingEdges.flatMap((inEdge) =>
          outgoingEdges.map((outEdge) => ({
            id: `auto-${inEdge.source}-${outEdge.target}-${Date.now()}`,
            source: inEdge.source,
            target: outEdge.target,
            type: "default" as const,
            markerEnd: { type: MarkerType.ArrowClosed },
          }))
        );
        updatedEdges = [...updatedEdges, ...newBridges];
      }
    }

    setNodes(updatedNodes);
    setEdges(updatedEdges);
    setSelectedNodeId(null);
    setShowConfirm(false);
  };

  const handleBranchLabelChange = (newLabel: string) => {
    if (!selectedNode || !selectedNode.data?.isBranch) return;

    setNodes((prevNodes) =>
      prevNodes.map((n) =>
        n.id === selectedNode.id
          ? {
              ...n,
              data: {
                ...n.data,
                label: newLabel,
              },
            }
          : n
      )
    );
  };

  const renderInputField = (key: string, value: any, type?: string) => {
    // Special handling for different input types
    if (key === "template" && selectedNode?.data?.kind === "send_email") {
      return (
        <select
          value={value || ""}
          onChange={(e) => handleInputChange(key, e.target.value)}
          className="w-full border rounded p-2 text-sm"
        >
          <option value="">Select a template</option>
          {emailTemplates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      );
    }

    if (key === "condition" && selectedNode?.data?.kind === "custom:if") {
      const condition = value || { "==": [1, 1] };
      const operator = Object.keys(condition)[0] || "==";
      const values = condition[operator] || [1, 1];

      return (
        <div className="space-y-2">
          <select
            value={operator}
            onChange={(e) => handleConditionChange(e.target.value, values[0], values[1])}
            className="w-full border rounded p-2 text-sm"
          >
            <option value="==">=== (equals)</option>
            <option value="!=">=!= (not equals)</option>
            <option value=">">&gt; (greater than)</option>
            <option value="<">&lt; (less than)</option>
            <option value=">=">&gt;= (greater or equal)</option>
            <option value="<=">&lt;= (less or equal)</option>
          </select>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Left value"
              value={values[0] || ""}
              onChange={(e) => handleConditionChange(operator, e.target.value, values[1])}
              className="flex-1 border rounded p-2 text-sm"
            />
            <input
              type="text"
              placeholder="Right value"
              value={values[1] || ""}
              onChange={(e) => handleConditionChange(operator, values[0], e.target.value)}
              className="flex-1 border rounded p-2 text-sm"
            />
          </div>
        </div>
      );
    }

    if (typeof value === "object" && value !== null) {
      return (
        <textarea
          value={JSON.stringify(value, null, 2)}
          onChange={(e) => {
            try {
              const parsed = JSON.parse(e.target.value);
              handleInputChange(key, parsed);
            } catch {
              // Keep as string if invalid JSON
              handleInputChange(key, e.target.value);
            }
          }}
          className="w-full border rounded p-2 text-sm font-mono"
          rows={4}
        />
      );
    }

    return (
      <input
        type={type === "number" ? "number" : "text"}
        value={value || ""}
        onChange={(e) => handleInputChange(key, e.target.value)}
        className="w-full border rounded p-2 text-sm"
        placeholder={`Enter ${key}`}
      />
    );
  };

  if (!selectedNode || isTrigger) {
    return (
      <div className="w-full h-full p-4 border-l bg-gray-50 flex items-center justify-center">
        <div className="text-center text-gray-500">
          <div className="text-lg mb-2">No Action Selected</div>
          <div className="text-sm">Click on an action node to configure it</div>
        </div>
      </div>
    );
  }

  // Special handling for branch nodes
  if (isBranchNode) {
    return (
      <div className="w-full h-full p-4 border-l bg-white overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Configure Branch</h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedNodeId(null)}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </Button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="text-sm text-gray-600 mb-1">Branch Type</div>
            <div className="text-sm font-medium capitalize">
              {selectedNode.data?.branchType} Branch
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1">
              Branch Label
            </label>
            <input
              type="text"
              value={selectedNode.data?.label || ""}
              onChange={(e) => handleBranchLabelChange(e.target.value)}
              className="w-full border rounded p-2 text-sm"
              placeholder="Enter custom label"
            />
          </div>

          <div>
            <div className="text-sm text-gray-600 mb-1">Node ID</div>
            <div className="text-xs font-mono text-gray-500">{selectedNode.id}</div>
          </div>

          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
            <div className="text-sm text-blue-800">
              <strong>Branch Node:</strong> This is a {selectedNode.data?.branchType} branch placeholder. 
              You can drag and drop actions onto this branch or connect other actions to it to build your conditional workflow.
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t">
          <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
            <DialogTrigger asChild>
              <Button 
                className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded transition-colors duration-200"
                style={{
                  backgroundColor: '#dc2626',
                  color: '#ffffff',
                  border: 'none'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#b91c1c';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#dc2626';
                }}
              >
                Delete Branch
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Delete this branch?</DialogTitle>
              <DialogDescription>
                This will remove the "{selectedNode.data?.label}" branch. Any actions connected to this branch will also be disconnected.
              </DialogDescription>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowConfirm(false)}>
                  Cancel
                </Button>
                <Button
                  className="bg-red-600 hover:bg-red-700 text-white"
                  style={{
                    backgroundColor: '#dc2626',
                    color: '#ffffff',
                    border: 'none'
                  }}
                  onClick={handleConfirmDelete}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#b91c1c';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#dc2626';
                  }}
                >
                  Confirm Delete
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    );
  }

  const inputs = selectedNode.data?.inputs || {};

  return (
    <div className="w-full h-full p-4 border-l bg-white overflow-y-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Configure Action</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedNodeId(null)}
          className="text-gray-500 hover:text-gray-700"
        >
          ✕
        </Button>
      </div>

      <div className="space-y-4">
        <div>
          <div className="text-sm text-gray-600 mb-1">Action Name</div>
          <div className="text-sm font-medium">{selectedNode.data?.label}</div>
        </div>

        <div>
          <div className="text-sm text-gray-600 mb-1">Type</div>
          <div className="text-sm font-mono bg-gray-100 px-2 py-1 rounded">
            {selectedNode.data?.kind}
          </div>
        </div>

        <div>
          <div className="text-sm text-gray-600 mb-1">Node ID</div>
          <div className="text-xs font-mono text-gray-500">{selectedNode.id}</div>
        </div>

        <hr className="my-4" />

        <div>
          <div className="text-sm font-medium mb-3">Configuration</div>
          <div className="space-y-3">
            {Object.entries(inputs).map(([key, value]) => (
              <div key={key}>
                <label className="block text-sm text-gray-700 mb-1 capitalize">
                  {key.replace(/([A-Z])/g, " $1").trim()}
                </label>
                {renderInputField(key, value)}
              </div>
            ))}
            
            {Object.keys(inputs).length === 0 && (
              <div className="text-sm text-gray-500 italic">
                No configuration options available for this action
              </div>
            )}
          </div>
        </div>

        {/* Action-specific hints */}
        {selectedNode.data?.kind === "custom:if" && (
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
            <div className="text-sm text-blue-800">
              <strong>If/Else Node:</strong> This node creates conditional branches in your workflow. 
              The True and False branch nodes should appear automatically. Connect actions to these branches to create conditional paths.
            </div>
          </div>
        )}

        {selectedNode.data?.kind === "send_email" && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded">
            <div className="text-sm text-green-800">
              <strong>Email Action:</strong> Send emails using predefined templates. 
              Make sure to select a template and provide recipient information.
            </div>
          </div>
        )}

        {selectedNode.data?.kind === "send_sms" && (
          <div className="mt-4 p-3 bg-purple-50 border border-purple-200 rounded">
            <div className="text-sm text-purple-800">
              <strong>SMS Action:</strong> Send text messages to phone numbers. 
              Ensure the recipient number is in the correct format.
            </div>
          </div>
        )}

        {selectedNode.data?.kind === "update_database" && (
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
            <div className="text-sm text-yellow-800">
              <strong>Database Action:</strong> Update records in your database. 
              Specify the table, record ID, and data to update.
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 pt-4 border-t">
      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
  <DialogTrigger asChild>
    <Button 
      className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded transition-colors duration-200"
      style={{
        backgroundColor: '#dc2626',
        color: '#ffffff',
        border: 'none'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = '#b91c1c';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = '#dc2626';
      }}
    >
      Delete Action
    </Button>
  </DialogTrigger>
  <DialogContent>
    <DialogTitle>Delete this action?</DialogTitle>
    <DialogDescription>
      This will remove "{selectedNode.data?.label}" and reconnect any connected paths automatically.
      {selectedNode.data?.kind === "custom:if" && " This will also remove the associated True and False branch nodes."}
    </DialogDescription>
    <DialogFooter>
      <Button variant="outline" onClick={() => setShowConfirm(false)}>
        Cancel
      </Button>
      <Button
        className="bg-red-600 hover:bg-red-700 text-white"
        style={{
          backgroundColor: '#dc2626',
          color: '#ffffff',
          border: 'none'
        }}
        onClick={handleConfirmDelete}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#b91c1c';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = '#dc2626';
        }}
      >
        Confirm Delete
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog> {/* ✅ Add this line */}
       </div>
    </div>
  );
}