"use client";
import { Plus, Trash2 } from "lucide-react";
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
  const [leadColumns, setLeadColumns] = useState<string[]>([]);
  const [loadingColumns, setLoadingColumns] = useState(false);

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

  useEffect(() => {
    const fetchLeadColumns = async () => {
      if (selectedNode?.data?.kind !== "update_lead_fields") return;
      
      setLoadingColumns(true);
      try {
        const supabase = createClient();
        
        // Get the table structure to get column names
        const { data, error } = await supabase
          .from('leads')
          .select('*')
          .limit(0);
        
        if (error) {
          console.error('Error fetching lead columns:', error);
          return;
        }
        
        // Common lead columns (you can customize this list)
        const commonColumns = [
          'first_name', 'last_name', 'full_name', 'email', 'phone',
          'company_name', 'gym_location', 'employee_key', 'has_password',
          'status', 'source', 'notes', 'address', 'company_address'
        ];
        
        setLeadColumns(commonColumns);
      } catch (error) {
        console.error('Error fetching lead columns:', error);
      } finally {
        setLoadingColumns(false);
      }
    };
  
    fetchLeadColumns();
  }, [selectedNode?.data?.kind]);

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

  const handleAddField = () => {
    if (!selectedNode) return;
    
    const currentFields = selectedNode.data?.inputs?.fields || [];
    const newField = { column: '', value: '' };
    
    handleInputChange('fields', [...currentFields, newField]);
  };
  
  const handleRemoveField = (index: number) => {
    if (!selectedNode) return;
    
    const currentFields = selectedNode.data?.inputs?.fields || [];
    const updatedFields = currentFields.filter((_: any, i: number) => i !== index);
    
    handleInputChange('fields', updatedFields);
  };
  
  const handleFieldChange = (index: number, key: 'column' | 'value', value: string) => {
    if (!selectedNode) return;
    
    const currentFields = [...(selectedNode.data?.inputs?.fields || [])];
    if (!currentFields[index]) {
      currentFields[index] = { column: '', value: '' };
    }
    
    currentFields[index][key] = value;
    handleInputChange('fields', currentFields);
  };

  // Get configuration fields based on action kind
  const getConfigurationFields = (actionKind: string, currentInputs: any = {}) => {
    const fields: Record<string, any> = {};

    switch (actionKind) {
      case "send_email":
        return {
          to: currentInputs.to || "",
          subject: currentInputs.subject || "",
          template: currentInputs.template || "",
          ...currentInputs
        };

      case "send_sms":
        return {
          to: currentInputs.to || "",
          message: currentInputs.message || "",
          ...currentInputs
        };

      case "call_webhook":
        return {
          url: currentInputs.url || "",
          method: currentInputs.method || "POST",
          payload: currentInputs.payload || {},
          ...currentInputs
        };

      case "update_lead_fields":
        return {
          leadId: currentInputs.leadId || "",
          fields: currentInputs.fields || [],
          ...currentInputs
        };

      case "generate_random_number":
        return {
          min: currentInputs.min || 1,
          max: currentInputs.max || 100,
          prefix: currentInputs.prefix || "",
          ...currentInputs
        };

      case "custom:if":
        return {
          condition: currentInputs.condition || { "==": [1, 1] },
          ...currentInputs
        };

      case "delay":
        return {
          duration: currentInputs.duration || 1,
          unit: currentInputs.unit || "minutes",
          ...currentInputs
        };

      case "transform_data":
        return {
          script: currentInputs.script || "",
          inputData: currentInputs.inputData || "",
          outputPath: currentInputs.outputPath || "",
          ...currentInputs
        };

      default:
        return currentInputs;
    }
  };

  const renderInputField = (key: string, value: any, type?: string) => {
    // Special handling for different input types

    if (key === "fields" && selectedNode?.data?.kind === "update_lead_fields") {
      const fields = Array.isArray(value) ? value : [];
      
      return (
        <div className="space-y-3">
          {fields.map((field: any, index: number) => (
            <div key={index} className="flex gap-2 items-start p-3 border rounded bg-gray-50">
              <div className="flex-1">
                <label className="block text-xs text-gray-600 mb-1">Column</label>
                <select
                  value={field.column || ""}
                  onChange={(e) => handleFieldChange(index, 'column', e.target.value)}
                  className="w-full border rounded p-2 text-sm"
                  disabled={loadingColumns}
                >
                  <option value="">Select column</option>
                  {leadColumns.map((column) => (
                    <option key={column} value={column}>
                      {column.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-xs text-gray-600 mb-1">Value</label>
                <input
                  type="text"
                  value={field.value || ""}
                  onChange={(e) => handleFieldChange(index, 'value', e.target.value)}
                  className="w-full border rounded p-2 text-sm"
                  placeholder="Enter value or reference (!ref(...))"
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleRemoveField(index)}
                className="mt-5 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
          
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddField}
            className="w-full border-dashed"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Field
          </Button>
          
          {fields.length === 0 && (
            <div className="text-sm text-gray-500 italic text-center py-2">
              No fields configured. Click "Add Field" to start.
            </div>
          )}
        </div>
      );
    }
    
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

    if (key === "method" && selectedNode?.data?.kind === "call_webhook") {
      return (
        <select
          value={value || "POST"}
          onChange={(e) => handleInputChange(key, e.target.value)}
          className="w-full border rounded p-2 text-sm"
        >
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="DELETE">DELETE</option>
        </select>
      );
    }

    if (key === "unit" && selectedNode?.data?.kind === "delay") {
      return (
        <select
          value={value || "minutes"}
          onChange={(e) => handleInputChange(key, e.target.value)}
          className="w-full border rounded p-2 text-sm"
        >
          <option value="seconds">Seconds</option>
          <option value="minutes">Minutes</option>
          <option value="hours">Hours</option>
          <option value="days">Days</option>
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

    if (key === "script" && selectedNode?.data?.kind === "transform_data") {
      return (
        <textarea
          value={value || ""}
          onChange={(e) => handleInputChange(key, e.target.value)}
          className="w-full border rounded p-2 text-sm font-mono"
          rows={6}
          placeholder="// Enter JavaScript code here&#10;return data;"
        />
      );
    }

    if (typeof value === "object" && value !== null && key !== "condition") {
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
        onChange={(e) => {
          const inputValue = type === "number" ? parseFloat(e.target.value) || 0 : e.target.value;
          handleInputChange(key, inputValue);
        }}
        className="w-full border rounded p-2 text-sm"
        placeholder={`Enter ${key.replace(/([A-Z])/g, " $1").trim()}`}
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

  // Get the configuration fields for this action type
  const actionKind = selectedNode.data?.kind;
  const currentInputs = selectedNode.data?.inputs || {};
  const configurationFields = getConfigurationFields(actionKind, currentInputs);

  // Ensure the node has proper inputs structure
  if (!selectedNode.data?.inputs && Object.keys(configurationFields).length > 0) {
    // Initialize the inputs on the node
    setNodes((prevNodes) =>
      prevNodes.map((n) =>
        n.id === selectedNode.id
          ? {
              ...n,
              data: {
                ...n.data,
                inputs: configurationFields,
              },
            }
          : n
      )
    );
  }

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
            {Object.entries(configurationFields).map(([key, value]) => (
              <div key={key}>
                <label className="block text-sm text-gray-700 mb-1 capitalize">
                  {key.replace(/([A-Z])/g, " $1").trim()}
                </label>
                {renderInputField(key, value, 
                  (key === 'min' || key === 'max' || key === 'duration') ? 'number' : 'text'
                )}
              </div>
            ))}
            
            {Object.keys(configurationFields).length === 0 && (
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

        {selectedNode.data?.kind === "update_lead_fields" && (
          <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded">
            <div className="text-sm text-orange-800">
              <strong>Update Lead Fields:</strong> Select specific database columns to update. 
              Use references like !ref($.event.data.leadId) for the Lead ID and !ref($.previous_step.result) for values from previous steps.
            </div>
          </div>
        )}

        {selectedNode.data?.kind === "generate_random_number" && (
          <div className="mt-4 p-3 bg-indigo-50 border border-indigo-200 rounded">
            <div className="text-sm text-indigo-800">
              <strong>Random Number Generator:</strong> Generates a random number within the specified range. 
              The result can be accessed in subsequent nodes using !ref($.step_name.result).
            </div>
          </div>
        )}

        {selectedNode.data?.kind === "call_webhook" && (
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
            <div className="text-sm text-yellow-800">
              <strong>Webhook Action:</strong> Call external webhooks with custom payloads. 
              Specify the URL, HTTP method, and JSON payload to send.
            </div>
          </div>
        )}

        {selectedNode.data?.kind === "delay" && (
          <div className="mt-4 p-3 bg-pink-50 border border-pink-200 rounded">
            <div className="text-sm text-pink-800">
              <strong>Delay Action:</strong> Pause workflow execution for a specified duration. 
              Choose the time unit and duration value.
            </div>
          </div>
        )}

        {selectedNode.data?.kind === "transform_data" && (
          <div className="mt-4 p-3 bg-cyan-50 border border-cyan-200 rounded">
            <div className="text-sm text-cyan-800">
              <strong>Transform Data:</strong> Use JavaScript to transform data in your workflow. 
              The script should return the transformed data.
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
        </Dialog>
      </div>
    </div>
  );
}