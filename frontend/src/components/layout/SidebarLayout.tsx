import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  FlaskConical,
  GitBranch,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Scale,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { type NavSectionId, useNexus } from '../../context/nexusContextStore';
import { StatusPill } from '../ui/Badges';

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: typeof LayoutDashboard;
  shortHint: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, shortHint: 'Executive summary' },
  { id: 'causal-graph', label: 'Causal Graph', icon: GitBranch, shortHint: 'DAG & assumptions' },
  { id: 'simulation', label: 'Multiverse Simulation', icon: Sparkles, shortHint: 'Monte Carlo & sensitivity' },
  { id: 'counterfactual', label: 'Counterfactual Replay', icon: Scale, shortHint: 'Paired policy deltas' },
  { id: 'stress-testing', label: 'Stress Testing', icon: ShieldAlert, shortHint: 'Adverse scenarios' },
  { id: 'uncertainty', label: 'Uncertainty Map', icon: HelpCircle, shortHint: 'Evidence & gaps' },
  { id: 'reports', label: 'Decision Reports', icon: FileText, shortHint: 'Unified review brief' },
  { id: 'experiment-lab', label: 'Experiment Lab', icon: FlaskConical, shortHint: 'Flagsmith A/B lab' },
  { id: 'system-status', label: 'System Status', icon: Activity, shortHint: 'API & health telemetry' },
];

export function SidebarLayout({ children }: { children: ReactNode }) {
  const {
    activeSection,
    navigate,
    selectedDomain,
    rootInfo,
    healthLive,
    healthReady,
    flagsmithStatus,
    assignment,
    errors,
  } = useNexus();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const backendUp = healthLive?.status === 'alive' && healthReady?.status === 'ready';
  const currentNav = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  const handleSelect = (id: NavSectionId) => {
    navigate(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0a0f1c] text-slate-200">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-500/40 bg-gradient-to-br from-blue-600/30 to-violet-600/30 text-sm font-bold text-white shadow-inner">
              ∞
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold tracking-wider text-white">NEXUS ∞</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                    v{rootInfo?.version ?? '0.1.0'}
                  </span>
                </div>
                <p className="truncate text-[11px] text-slate-400">
                  Autonomous Reality Testing Engine
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-lg border border-slate-800 p-1.5 text-slate-400 transition hover:border-slate-700 hover:text-slate-100 lg:inline-flex"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg border border-slate-800 p-1.5 text-slate-400 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Domain pill */}
        {!collapsed && (
          <div className="mx-3 mt-3 rounded-xl border border-slate-800/90 bg-[#0d1425] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
              <Compass className="h-3 w-3 text-blue-400" />
              Decision Domain
            </div>
            <p className="mt-1 truncate text-xs font-medium text-slate-200">{selectedDomain}</p>
          </div>
        )}

        {/* Navigation links */}
        <nav className="mt-3 space-y-1 px-2.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                title={collapsed ? item.label : undefined}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  isActive
                    ? 'border border-blue-500/35 bg-gradient-to-r from-blue-600/20 to-violet-600/15 text-white shadow-sm'
                    : 'border border-transparent text-slate-400 hover:bg-slate-800/45 hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition ${
                    isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{item.label}</div>
                    <div className="truncate text-[11px] text-slate-500">{item.shortHint}</div>
                  </div>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer tagline */}
      {!collapsed && (
        <div className="border-t border-slate-800/80 px-4 py-3.5 text-[11px] leading-relaxed text-slate-500">
          <p className="font-medium text-slate-400">
            Understand causes. Challenge futures. Validate decisions.
          </p>
          <p className="mt-1 font-mono text-[10px] text-slate-600">
            NEXUS ∞ • Version 0.1.0
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#070b14] text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-800/80 transition-all duration-200 lg:block ${
          collapsed ? 'w-[74px]' : 'w-[264px]'
        }`}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[272px] border-r border-slate-800 bg-[#0a0f1c]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070b14]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-slate-800 p-1.5 text-slate-300 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-semibold text-white sm:text-lg">
                    {currentNav.label}
                  </h1>
                  <span className="hidden rounded-md border border-slate-800 bg-slate-900/90 px-2 py-0.5 text-[11px] text-slate-400 sm:inline">
                    {selectedDomain}
                  </span>
                </div>
                <p className="hidden text-xs text-slate-400 sm:block">
                  Understand causes. Challenge futures. Validate decisions.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusPill
                tone={backendUp ? 'emerald' : errors.health ? 'rose' : 'amber'}
                label={backendUp ? 'API Operational' : errors.health ? 'API Degraded' : 'Checking API'}
              />
              <StatusPill
                tone={flagsmithStatus?.mode === 'live' ? 'blue' : 'slate'}
                label={
                  flagsmithStatus
                    ? `Flagsmith: ${flagsmithStatus.mode}`
                    : 'Flagsmith: Checking'
                }
              />
              {assignment && (
                <StatusPill
                  tone={assignment.experience === 'interactive' ? 'violet' : 'slate'}
                  label={`Exp: ${assignment.experience}`}
                />
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
