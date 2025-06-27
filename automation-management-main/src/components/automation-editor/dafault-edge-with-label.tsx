// components/automation-editor/DefaultEdgeWithLabel.tsx
import { BaseEdge, EdgeLabelRenderer, EdgeProps, getBezierPath } from "reactflow";

export function DefaultEdgeWithLabel({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  markerEnd,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
  });

  return (
    <>
      <BaseEdge path={edgePath} id={id} markerEnd={markerEnd} />
      {data?.conditional?.type && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              background: "white",
              padding: "2px 6px",
              fontSize: 12,
              border: "1px solid #999",
              borderRadius: 4,
              pointerEvents: "none",
            }}
          >
            {data.conditional.type}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
