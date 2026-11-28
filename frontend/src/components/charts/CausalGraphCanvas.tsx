import { useMemo } from 'react';
import type { CausalEdge, CausalGraph, CausalNode, CausalValidation } from '../../types/api';
import { causalEdgeKey } from '../../utils/formatters';

interface CausalGraphCanvasProps {
  graph: CausalGraph;
  validation: CausalValidation | null;
  selectedNodeId: string | null;
  selectedEdgeKey: string | null;
  onSelectNode: (node: CausalNode) => void;
  onSelectEdge: (edge: CausalEdge) => void;
}

export function CausalGraphCanvas({
  graph,
  validation,
  selectedNodeId,
  selectedEdgeKey,
  onSelectNode,
  onSelectEdge,
}: CausalGraphCanvasProps) {
  const layout = useMemo(() => {
    const incoming = new Map<string, string[]>();
    for (const node of graph.nodes) {
      incoming.set(node.id, []);
    }
    for (const edge of graph.edges) {
      const list = incoming.get(edge.target);
      if (list) list.push(edge.source);
    }

    const order =
      validation && validation.topological_order.length > 0
        ? validation.topological_order
        : graph.nodes.map((n) => n.id);

    const depth = new Map<string, number>();
    for (const id of order) {
      const parents = incoming.get(id) ?? [];
      if (parents.length === 0) {
        depth.set(id, 0);
      } else {
        const maxParent = Math.max(...parents.map((p) => depth.get(p) ?? 0));
        depth.set(id, maxParent + 1);
      }
    }

    const columns = new Map<number, CausalNode[]>();
    const nodeById = new Map(graph.nodes.map((n) => [n.id, n]));
    for (const id of order) {
      const node = nodeById.get(id);
      if (!node) continue;
      const col = depth.get(id) ?? 0;
      const group = columns.get(col) ?? [];
      group.push(node);
      columns.set(col, group);
    }

    const maxCol = Math.max(0, ...Array.from(columns.keys()));
    const maxRows = Math.max(1, ...Array.from(columns.values()).map((c) => c.length));

    const nodeW = 188;
    const nodeH = 68;
    const colGap = 96;
    const rowGap = 32;
    const padX = 36;
    const padY = 36;

    const width = padX * 2 + (maxCol + 1) * nodeW + maxCol * colGap;
    const height = Math.max(420, padY * 2 + maxRows * nodeH + (maxRows - 1) * rowGap);

    const positions = new Map<string, { x: number; y: number }>();
    for (let col = 0; col <= maxCol; col++) {
      const colNodes = columns.get(col) ?? [];
      const totalColHeight = colNodes.length * nodeH + Math.max(0, colNodes.length - 1) * rowGap;
      const startY = (height - totalColHeight) / 2;
      colNodes.forEach((node, idx) => {
        positions.set(node.id, {
          x: padX + col * (nodeW + colGap),
          y: startY + idx * (nodeH + rowGap),
        });
      });
    }

    return { positions, width, height, nodeW, nodeH };
  }, [graph, validation]);

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800/90 bg-[#060911] p-2">
      <svg
        viewBox={`0 0 ${layout.width} ${layout.height}`}
        className="h-auto min-w-[820px] w-full select-none"
        role="img"
        aria-label={`Causal DAG for ${graph.name}`}
      >
        <defs>
          <marker
            id="arrow-positive"
            markerWidth="9"
            markerHeight="9"
            refX="8"
            refY="4.5"
            orient="auto"
          >
            <path d="M0,1 L8,4.5 L0,8 Z" fill="#38bdf8" />
          </marker>
          <marker
            id="arrow-negative"
            markerWidth="9"
            markerHeight="9"
            refX="8"
            refY="4.5"
            orient="auto"
          >
            <path d="M0,1 L8,4.5 L0,8 Z" fill="#fb7185" />
          </marker>
          <marker
            id="arrow-selected"
            markerWidth="9"
            markerHeight="9"
            refX="8"
            refY="4.5"
            orient="auto"
          >
            <path d="M0,1 L8,4.5 L0,8 Z" fill="#a78bfa" />
          </marker>
        </defs>

        {/* Subtle dot grid */}
        <pattern id="nexus-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="1" fill="#1e293b" opacity="0.6" />
        </pattern>
        <rect width={layout.width} height={layout.height} fill="url(#nexus-grid)" rx="12" />

        {/* Edges */}
        {graph.edges.map((edge) => {
          const from = layout.positions.get(edge.source);
          const to = layout.positions.get(edge.target);
          if (!from || !to) return null;

          const startX = from.x + layout.nodeW;
          const startY = from.y + layout.nodeH / 2;
          const endX = to.x - 4;
          const endY = to.y + layout.nodeH / 2;
          const midX = (startX + endX) / 2;
          const d = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;

          const key = causalEdgeKey(edge);
          const isSelected = selectedEdgeKey === key;
          const isConnectedToNode =
            selectedNodeId !== null &&
            (edge.source === selectedNodeId || edge.target === selectedNodeId);
          const isNegative = edge.relationship === 'negative';

          const stroke = isSelected
            ? '#a78bfa'
            : isNegative
              ? '#fb7185'
              : '#38bdf8';

          const markerEnd = isSelected
            ? 'url(#arrow-selected)'
            : isNegative
              ? 'url(#arrow-negative)'
              : 'url(#arrow-positive)';

          return (
            <g
              key={key}
              className="cursor-pointer"
              onClick={() => onSelectEdge(edge)}
            >
              {/* Wider invisible hit target */}
              <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
              <path
                d={d}
                fill="none"
                stroke={stroke}
                strokeWidth={isSelected || isConnectedToNode ? 2.6 : 1.75}
                strokeDasharray={edge.evidence_status === 'assumption' ? '6 4' : undefined}
                opacity={
                  selectedNodeId && !isConnectedToNode && !isSelected
                    ? 0.28
                    : isSelected || isConnectedToNode
                      ? 1
                      : 0.72
                }
                markerEnd={markerEnd}
              />
            </g>
          );
        })}

        {/* Nodes */}
        {graph.nodes.map((node) => {
          const pos = layout.positions.get(node.id);
          if (!pos) return null;
          const isSelected = selectedNodeId === node.id;
          const isTarget = node.id === 'operating_profit';
          const isPolicy = node.id === 'refund_window_days';

          const borderColor = isSelected
            ? '#a78bfa'
            : isPolicy
              ? '#3b82f6'
              : isTarget
                ? '#10b981'
                : '#334155';

          return (
            <g
              key={node.id}
              transform={`translate(${pos.x}, ${pos.y})`}
              className="cursor-pointer"
              onClick={() => onSelectNode(node)}
            >
              <rect
                width={layout.nodeW}
                height={layout.nodeH}
                rx={12}
                fill={isSelected ? '#1a1b36' : '#0f172a'}
                stroke={borderColor}
                strokeWidth={isSelected ? 2.2 : 1.25}
              />
              <text
                x={12}
                y={24}
                fill="#f8fafc"
                fontSize="12.5"
                fontWeight="600"
              >
                {node.label}
              </text>
              <text x={12} y={42} fill="#94a3b8" fontSize="10.5" fontFamily="monospace">
                {node.unit}
              </text>
              <rect
                x={layout.nodeW - 86}
                y={42}
                width={76}
                height={18}
                rx={9}
                fill="#1e1b4b"
                stroke="#6366f1"
                strokeOpacity="0.45"
              />
              <text
                x={layout.nodeW - 48}
                y={54}
                textAnchor="middle"
                fill="#c4b5fd"
                fontSize="9.5"
                fontWeight="600"
              >
                {node.evidence_status}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
