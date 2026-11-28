import { AlertTriangle, CheckCircle2, GitBranch, Info, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CausalGraphCanvas } from '../components/charts/CausalGraphCanvas';
import { causalEdgeKey } from '../utils/formatters';
import { EvidenceBadge, StatusPill } from '../components/ui/Badges';
import { KpiCard, Panel, SectionHeader } from '../components/ui/Card';
import { EmptyState, ErrorBanner, LoadingState } from '../components/ui/States';
import { useNexus } from '../context/nexusContextStore';
import type { CausalEdge, CausalNode } from '../types/api';

export function CausalGraphView() {
  const { causalGraph, causalValidation, loadingMap, errors, refreshCausal } = useNexus();

  const [selectedNode, setSelectedNode] = useState<CausalNode | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<CausalEdge | null>(null);

  const validation = causalValidation ?? causalGraph?.validation ?? null;
  const graph = causalGraph?.graph ?? null;

  const nodeConnectedEdges = useMemo(() => {
    if (!graph || !selectedNode) return { incoming: [], outgoing: [] };
    return {
      incoming: graph.edges.filter((e) => e.target === selectedNode.id),
      outgoing: graph.edges.filter((e) => e.source === selectedNode.id),
    };
  }, [graph, selectedNode]);

  return (
    <div className="space-y-6">
      {/* Assumption Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-500/8 p-4 text-xs leading-relaxed text-blue-100/90">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
        <div>
          <span className="font-semibold text-blue-200">
            Structural Hypothesis Model (Not Proven Empirical Causality):
          </span>{' '}
          Every node and directional edge below represents an explicit domain assumption used by
          NEXUS for simulation and counterfactual testing. Assumed mechanisms must not be
          interpreted as proven real-world causal effects without empirical validation.
        </div>
      </div>

      {errors.causal && (
        <ErrorBanner
          title="Failed to Load Causal Graph"
          message={errors.causal}
          onRetry={() => void refreshCausal()}
        />
      )}

      {/* Validation KPIs */}
      {validation && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Graph Validation"
            value={validation.valid ? 'Valid DAG' : 'Invalid'}
            hint={`Cycles detected: ${validation.cycles.length}`}
            accent={validation.valid ? 'emerald' : 'rose'}
            badge={
              <StatusPill
                ok={validation.valid}
                label={validation.valid ? 'Passed' : 'Failed'}
              />
            }
          />
          <KpiCard
            label="DAG / Acyclic Status"
            value={validation.is_acyclic ? 'Acyclic' : 'Cyclic'}
            hint="Verified via GET /api/v1/causal/validate"
            accent={validation.is_acyclic ? 'blue' : 'rose'}
            badge={
              <StatusPill
                tone={validation.is_acyclic ? 'blue' : 'rose'}
                label={validation.is_acyclic ? 'is_acyclic: true' : 'Cycle Found'}
              />
            }
          />
          <KpiCard
            label="Causal Variables"
            value={String(validation.node_count)}
            hint="Model nodes in current graph"
            accent="violet"
          />
          <KpiCard
            label="Assumed Mechanisms"
            value={String(validation.edge_count)}
            hint="Directed causal edges"
            accent="violet"
          />
        </div>
      )}

      {/* Main Graph + Inspector */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <SectionHeader
            title={graph ? graph.name : 'Causal Structure'}
            subtitle={graph?.description ?? 'Directed acyclic graph returned by backend'}
            badge={
              validation && (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs text-slate-300">
                  <GitBranch className="h-3 w-3 text-violet-400" />
                  {validation.node_count} nodes • {validation.edge_count} edges
                </span>
              )
            }
            actions={
              <button
                type="button"
                disabled={Boolean(loadingMap.causal)}
                onClick={() => void refreshCausal()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingMap.causal ? 'animate-spin' : ''}`} />
                Re-validate DAG
              </button>
            }
          />

          {loadingMap.causal && !graph ? (
            <LoadingState label="Loading causal graph and validation..." />
          ) : graph ? (
            <div className="space-y-4">
              <CausalGraphCanvas
                graph={graph}
                validation={validation}
                selectedNodeId={selectedNode?.id ?? null}
                selectedEdgeKey={selectedEdge ? causalEdgeKey(selectedEdge) : null}
                onSelectNode={(node) => {
                  setSelectedNode(node);
                  setSelectedEdge(null);
                }}
                onSelectEdge={(edge) => {
                  setSelectedEdge(edge);
                  setSelectedNode(null);
                }}
              />
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-5 border-t-2 border-dashed border-sky-400" />
                  Positive assumed relationship
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-5 border-t-2 border-dashed border-rose-400" />
                  Negative assumed relationship
                </span>
                <span className="text-slate-500">
                  Click any node or edge to inspect evidence status and mechanism.
                </span>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No causal graph loaded"
              description="Click Re-validate DAG to fetch the causal graph from /api/v1/causal/graph."
            />
          )}
        </Panel>

        {/* Inspector Panel */}
        <Panel>
          <SectionHeader
            title="Node & Edge Inspector"
            subtitle="Inspect individual assumptions and evidence status"
          />
          {selectedNode ? (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-violet-500/35 bg-violet-500/10 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{selectedNode.label}</span>
                  <EvidenceBadge status={selectedNode.evidence_status} />
                </div>
                <p className="mt-1 font-mono text-[11px] text-slate-400">
                  id: {selectedNode.id} • unit: {selectedNode.unit}
                </p>
                <p className="mt-2.5 leading-relaxed text-slate-200">{selectedNode.description}</p>
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-slate-300">
                  Incoming Drivers ({nodeConnectedEdges.incoming.length})
                </h4>
                {nodeConnectedEdges.incoming.length === 0 ? (
                  <p className="text-slate-500">Exogenous root variable (no incoming edges).</p>
                ) : (
                  nodeConnectedEdges.incoming.map((edge) => (
                    <button
                      key={causalEdgeKey(edge)}
                      type="button"
                      onClick={() => {
                        setSelectedEdge(edge);
                        setSelectedNode(null);
                      }}
                      className="block w-full rounded-lg border border-slate-800 bg-[#080d18] p-2.5 text-left hover:border-slate-700"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-slate-200">{edge.source}</span>
                        <span
                          className={
                            edge.relationship === 'negative' ? 'text-rose-400' : 'text-sky-400'
                          }
                        >
                          {edge.relationship}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-400">{edge.mechanism}</p>
                    </button>
                  ))
                )}
              </div>

              <div className="space-y-2">
                <h4 className="font-semibold text-slate-300">
                  Outgoing Effects ({nodeConnectedEdges.outgoing.length})
                </h4>
                {nodeConnectedEdges.outgoing.length === 0 ? (
                  <p className="text-slate-500">Terminal outcome node (no outgoing edges).</p>
                ) : (
                  nodeConnectedEdges.outgoing.map((edge) => (
                    <button
                      key={causalEdgeKey(edge)}
                      type="button"
                      onClick={() => {
                        setSelectedEdge(edge);
                        setSelectedNode(null);
                      }}
                      className="block w-full rounded-lg border border-slate-800 bg-[#080d18] p-2.5 text-left hover:border-slate-700"
                    >
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-slate-200">&rarr; {edge.target}</span>
                        <span
                          className={
                            edge.relationship === 'negative' ? 'text-rose-400' : 'text-sky-400'
                          }
                        >
                          {edge.relationship}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-400">{edge.mechanism}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : selectedEdge ? (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-blue-500/35 bg-blue-500/10 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-white">
                    {selectedEdge.source} &rarr; {selectedEdge.target}
                  </span>
                  <EvidenceBadge status={selectedEdge.evidence_status} />
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-slate-400">Assumed Direction:</span>
                  <span
                    className={`font-semibold capitalize ${
                      selectedEdge.relationship === 'negative' ? 'text-rose-300' : 'text-sky-300'
                    }`}
                  >
                    {selectedEdge.relationship}
                  </span>
                </div>
                <p className="mt-2.5 leading-relaxed text-slate-200">{selectedEdge.mechanism}</p>
              </div>
              <p className="text-slate-400">
                Disclaimer: This relationship has evidence status{' '}
                <span className="font-mono text-amber-300">{selectedEdge.evidence_status}</span>{' '}
                and is not a proven empirical causal effect.
              </p>
            </div>
          ) : (
            <EmptyState
              title="Select a node or edge"
              description="Click any node or directional arrow in the graph or in the tables below to inspect its assumed mechanism and evidence status."
            />
          )}

          {validation && (
            <div className="mt-5 border-t border-slate-800 pt-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-300">
                {validation.is_acyclic ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                )}
                Topological Order ({validation.topological_order.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {validation.topological_order.map((nodeId, idx) => (
                  <span
                    key={nodeId}
                    className="rounded-md border border-slate-800 bg-[#080d18] px-2 py-0.5 font-mono text-[10px] text-slate-300"
                  >
                    {idx + 1}. {nodeId}
                  </span>
                ))}
              </div>
            </div>
          )}
        </Panel>
      </div>

      {/* Nodes & Relationships Tables */}
      {graph && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel>
            <SectionHeader title="Graph Nodes" subtitle="Click a row to inspect node details" />
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Label</th>
                    <th className="py-2 pr-3 font-medium">Unit</th>
                    <th className="py-2 font-medium">Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {graph.nodes.map((node) => (
                    <tr
                      key={node.id}
                      onClick={() => {
                        setSelectedNode(node);
                        setSelectedEdge(null);
                      }}
                      className={`cursor-pointer transition hover:bg-slate-800/40 ${
                        selectedNode?.id === node.id ? 'bg-violet-500/10' : ''
                      }`}
                    >
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-100">{node.label}</div>
                        <div className="font-mono text-[10px] text-slate-500">{node.id}</div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">{node.unit}</td>
                      <td className="py-2.5">
                        <EvidenceBadge status={node.evidence_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel>
            <SectionHeader
              title="Assumed Causal Relationships"
              subtitle="Click an edge to inspect its mechanism"
            />
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Edge</th>
                    <th className="py-2 pr-3 font-medium">Direction</th>
                    <th className="py-2 font-medium">Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {graph.edges.map((edge) => (
                    <tr
                      key={causalEdgeKey(edge)}
                      onClick={() => {
                        setSelectedEdge(edge);
                        setSelectedNode(null);
                      }}
                      className={`cursor-pointer transition hover:bg-slate-800/40 ${
                        selectedEdge && causalEdgeKey(selectedEdge) === causalEdgeKey(edge)
                          ? 'bg-blue-500/10'
                          : ''
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-200">
                        {edge.source} &rarr; {edge.target}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`font-semibold capitalize ${
                            edge.relationship === 'negative' ? 'text-rose-300' : 'text-sky-300'
                          }`}
                        >
                          {edge.relationship}
                        </span>
                      </td>
                      <td className="py-2.5">
                        <EvidenceBadge status={edge.evidence_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}
