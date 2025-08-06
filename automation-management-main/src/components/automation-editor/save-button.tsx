"use client";

import { useWorkflowState } from "@/components/automation-editor/workflow-provider";
import { SaveIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { updateWorkflow } from "@/app/actions";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SaveButton({ workflowDraft }: { workflowDraft: any }) {
  const router = useRouter();
  const graph = useWorkflowState();
  const [isSaving, setIsSaving] = useState(false);

  // Function to sort actions based on execution order by following edges
  const sortActionsByExecutionOrder = (nodes: any[], edges: any[]) => {
    console.log("🔄 Sorting actions by execution order...");
    
    // Filter out trigger and branch nodes to get actual actions
    const actionNodes = nodes.filter(node => 
      node.id !== "$source" && !node.data?.isTrigger && !node.data?.isBranch
    );
    
    // Create adjacency map from edges
    const adjacencyMap = new Map<string, string[]>();
    const incomingCount = new Map<string, number>();
    
    // Initialize maps
    actionNodes.forEach(node => {
      adjacencyMap.set(node.id, []);
      incomingCount.set(node.id, 0);
    });
    
    // Build adjacency list and count incoming edges
    edges.forEach(edge => {
      // Only count edges between actual action nodes (not from trigger)
      if (edge.source !== "$source" && 
          actionNodes.find(n => n.id === edge.source) &&
          actionNodes.find(n => n.id === edge.target) &&
          !nodes.find(n => n.id === edge.source)?.data?.isBranch &&
          !nodes.find(n => n.id === edge.target)?.data?.isBranch) {
        
        const sourceTargets = adjacencyMap.get(edge.source) || [];
        sourceTargets.push(edge.target);
        adjacencyMap.set(edge.source, sourceTargets);
        
        const currentCount = incomingCount.get(edge.target) || 0;
        incomingCount.set(edge.target, currentCount + 1);
      }
    });
    
    // Find the first action (connected directly to trigger)
    const triggerEdges = edges.filter(edge => edge.source === "$source");
    const firstActionIds = triggerEdges.map(edge => edge.target);
    
    console.log("🔍 Debug info:", {
      actionNodeIds: actionNodes.map(n => n.id),
      adjacencyMap: Object.fromEntries(adjacencyMap),
      incomingCount: Object.fromEntries(incomingCount),
      firstActionIds
    });
    
    // Perform topological sort to get execution order
    const sortedActions: any[] = [];
    const queue: string[] = [];
    
    // Start with actions connected directly to trigger
    firstActionIds.forEach(actionId => {
      if (actionNodes.find(n => n.id === actionId)) {
        queue.push(actionId);
      }
    });
    
    // Also add any actions with no incoming edges from other actions
    actionNodes.forEach(node => {
      const incomingFromActions = incomingCount.get(node.id) || 0;
      const isFirstAction = firstActionIds.includes(node.id);
      
      if (incomingFromActions === 0 && !isFirstAction) {
        queue.push(node.id);
      }
    });
    
    console.log("🚀 Starting queue:", queue);
    
    // Process queue
    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const currentNode = actionNodes.find(n => n.id === currentId);
      
      if (currentNode && !sortedActions.find(a => a.id === currentId)) {
        sortedActions.push({
          id: currentNode.id,
          name: currentNode.data.label,
          kind: currentNode.data.kind,
          inputs: currentNode.data.inputs || {},
        });
        
        console.log(`✅ Added to sorted: ${currentNode.data.label} (${currentId.slice(-8)})`);
        
        // Reduce incoming count for connected nodes
        const targets = adjacencyMap.get(currentId) || [];
        targets.forEach(targetId => {
          const newCount = (incomingCount.get(targetId) || 0) - 1;
          incomingCount.set(targetId, newCount);
          
          console.log(`📉 Reduced incoming count for ${targetId.slice(-8)}: ${newCount}`);
          
          if (newCount === 0 && !queue.includes(targetId)) {
            queue.push(targetId);
            console.log(`➕ Added to queue: ${targetId.slice(-8)}`);
          }
        });
      }
    }
    
    // Handle any remaining nodes (shouldn't happen in a well-formed workflow)
    actionNodes.forEach(node => {
      if (!sortedActions.find(a => a.id === node.id)) {
        console.warn("⚠️ Orphaned action found:", node.data.label, "- adding to end");
        sortedActions.push({
          id: node.id,
          name: node.data.label,
          kind: node.data.kind,
          inputs: node.data.inputs || {},
        });
      }
    });
    
    console.log("✅ Final execution order:", 
      sortedActions.map((a, i) => `${i + 1}. ${a.name} (${a.id.slice(-8)})`));
    
    // Validate that we have all actions
    if (sortedActions.length !== actionNodes.length) {
      console.error("❌ Action count mismatch!", {
        expected: actionNodes.length,
        actual: sortedActions.length,
        missing: actionNodes.filter(n => !sortedActions.find(a => a.id === n.id))
      });
    }
    
    return sortedActions;
  };

  // Function to sort edges based on execution order
  const sortEdgesByExecutionOrder = (edges: any[], sortedActions: any[]) => {
    console.log("🔄 Sorting edges by execution order...");
    
    // Create a map of action IDs to their execution order index
    const executionOrderMap = new Map<string, number>();
    sortedActions.forEach((action, index) => {
      executionOrderMap.set(action.id, index);
    });
    
    // Add trigger with index -1 so it comes first
    executionOrderMap.set("$source", -1);
    
    console.log("📊 Execution order map:", Object.fromEntries(executionOrderMap));
    
    // Sort edges by the execution order of their source node
    const sortedEdges = [...edges].sort((a, b) => {
      const aSourceOrder = executionOrderMap.get(a.from) ?? 999;
      const bSourceOrder = executionOrderMap.get(b.from) ?? 999;
      
      // If source order is the same, sort by target order
      if (aSourceOrder === bSourceOrder) {
        const aTargetOrder = executionOrderMap.get(a.to) ?? 999;
        const bTargetOrder = executionOrderMap.get(b.to) ?? 999;
        return aTargetOrder - bTargetOrder;
      }
      
      return aSourceOrder - bSourceOrder;
    });
    
    console.log("✅ Edges sorted by execution order:", 
      sortedEdges.map((e, i) => {
        const sourceName = e.from === "$source" ? "Trigger" : 
          sortedActions.find(a => a.id === e.from)?.name || "Unknown";
        const targetName = sortedActions.find(a => a.id === e.to)?.name || "Unknown";
        return `${i + 1}. ${sourceName} → ${targetName}`;
      })
    );
    
    return sortedEdges;
  };

  const handleSave = async () => {
    setIsSaving(true);

    try {
      // Step 1: Sort actions by execution order instead of using arbitrary node order
      const actions = sortActionsByExecutionOrder(graph.nodes, graph.edges);
      
      console.log("💾 Saving actions in execution order:", actions.map(a => a.name));

      // Step 2: Build node lookup
      const nodeMap = Object.fromEntries(graph.nodes.map(n => [n.id, n]));

      // Step 3: Process edges
      const processedEdges = graph.edges
        .map(edge => {
          const sourceNode = nodeMap[edge.source];
          const targetNode = nodeMap[edge.target];

          // Handle edges from true/false placeholders to real actions
          if (sourceNode?.data?.isBranch && !targetNode?.data?.isBranch) {
            const branchType = sourceNode.data.branchType; // 'true' or 'false'
            const parentEdge = graph.edges.find(e => e.target === sourceNode.id);
            const parentIfNodeId = parentEdge?.source;

            if (!parentIfNodeId) return null;

            const conditional =
              branchType === "true"
                ? { type: "if", ref: "!ref($.output.result)" }
                : { type: "else", ref: "!ref($.output.result)" };

            return {
              from: parentIfNodeId,
              to: edge.target,
              conditional,
              type: edge.type || "default",
              label: edge.label,
            };
          }

          // Skip direct if-node → action edge if same action is also targeted by a branch
          if (
            sourceNode?.data?.kind === "custom:if" &&
            graph.edges.some(
              e =>
                e.target === edge.target &&
                nodeMap[e.source]?.data?.isBranch
            )
          ) {
            return null;
          }

          // Skip placeholder edges entirely
          if (sourceNode?.data?.isBranch || targetNode?.data?.isBranch) {
            return null;
          }

          // Default edge
          const edgeData: any = {
            from: edge.source,
            to: edge.target,
            type: edge.type || "default",
          };

          if (edge.data?.conditional) {
            edgeData.conditional = edge.data.conditional;
          }

          if (edge.label && !edge.data?.conditional) {
            edgeData.label = edge.label;
          }

          return edgeData;
        })
        .filter(Boolean);

      // Sort edges by execution order for proper Inngest execution
      const edges = sortEdgesByExecutionOrder(processedEdges, actions);
      
      console.log("💾 Saving edges in execution order:", edges.length, "edges");

      // Step 4: Save UI state for restoration (excluding placeholder branches)
      const filteredNodes = graph.nodes.filter(node => !node.data?.isBranch);
      const filteredEdges = graph.edges.filter(edge => {
        const sourceNode = nodeMap[edge.source];
        const targetNode = nodeMap[edge.target];
        // Filter out edges connected to placeholder branches
        return !sourceNode?.data?.isBranch && !targetNode?.data?.isBranch;
      });

      console.log("💾 Saving UI state:", filteredNodes.length, "nodes,", filteredEdges.length, "edges");
      console.log("💾 Node positions before save:", filteredNodes.map(n => ({ 
        id: n.id, 
        label: n.data?.label,
        x: n.position.x, 
        y: n.position.y 
      })));

      // Sort UI state nodes to match execution order for consistent restoration
      const sortedUINodes = [...filteredNodes].sort((a, b) => {
        // Trigger always comes first
        if (a.data?.isTrigger) return -1;
        if (b.data?.isTrigger) return 1;
        
        // For action nodes, sort by execution order
        const aIndex = actions.findIndex(action => action.id === a.id);
        const bIndex = actions.findIndex(action => action.id === b.id);
        
        // If not found in actions (shouldn't happen), keep original order
        if (aIndex === -1 && bIndex === -1) return 0;
        if (aIndex === -1) return 1;
        if (bIndex === -1) return -1;
        
        return aIndex - bIndex;
      });

      console.log("💾 UI nodes sorted by execution order:", 
        sortedUINodes.map(n => `${n.data?.label || 'Trigger'} (${n.id.slice(-8)})`));

      // Ensure we have complete node data for restoration
      const completeNodes = sortedUINodes.map(node => ({
        ...node,
        // Ensure position is always saved
        position: { 
          x: node.position?.x || 0, 
          y: node.position?.y || 0 
        },
        // Ensure data is complete
        data: {
          ...node.data,
          // Make sure essential properties are preserved
          label: node.data?.label || 'Unknown Action',
          kind: node.data?.kind || 'unknown',
          inputs: node.data?.inputs || {},
        }
      }));

      // Ensure we have complete edge data for restoration
      const completeEdges = filteredEdges.map(edge => ({
        ...edge,
        // Preserve all edge properties
        source: edge.source,
        target: edge.target,
        type: edge.type || 'default',
        data: edge.data || {},
        label: edge.label,
        style: edge.style,
        markerEnd: edge.markerEnd,
      }));

      const workflowUIState = {
        nodes: completeNodes,
        edges: completeEdges,
        lastModified: new Date().toISOString(),
        version: "1.0", // Add version for future compatibility
      };

      console.log("💾 Complete UI state being saved:", {
        nodeCount: completeNodes.length,
        edgeCount: completeEdges.length,
        nodePositions: completeNodes.map(n => ({ id: n.id, x: n.position.x, y: n.position.y }))
      });

      const updatedWorkflow = {
        ...workflowDraft,
        workflow: {
          actions,
          edges,
        },
        ui_state: workflowUIState,
      };

      await updateWorkflow(updatedWorkflow);
      router.push("/dashboard/automation");
    } catch (error) {
      console.error("Failed to save workflow:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Button
      onClick={handleSave}
      disabled={isSaving}
      className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed px-6 py-2 rounded-lg shadow-md hover:shadow-lg transition-all duration-200 font-medium"
    >
      <SaveIcon className="w-4 h-4" />
      {isSaving ? "Saving..." : "Save changes"}
    </Button>
  );
}
