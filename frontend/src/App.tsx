import { SidebarLayout } from './components/layout/SidebarLayout';
import { NexusProvider } from './context/NexusContext';
import { useNexus } from './context/nexusContextStore';
import { CausalGraphView } from './views/CausalGraphView';
import { CounterfactualView } from './views/CounterfactualView';
import { DecisionReportsView } from './views/DecisionReportsView';
import { ExperimentLabView } from './views/ExperimentLabView';
import { OverviewView } from './views/OverviewView';
import { SimulationView } from './views/SimulationView';
import { StressTestingView } from './views/StressTestingView';
import { SystemStatusView } from './views/SystemStatusView';
import { UncertaintyMapView } from './views/UncertaintyMapView';

function NexusViewRouter() {
  const { activeSection } = useNexus();

  switch (activeSection) {
    case 'overview':
      return <OverviewView />;
    case 'causal-graph':
      return <CausalGraphView />;
    case 'simulation':
      return <SimulationView />;
    case 'counterfactual':
      return <CounterfactualView />;
    case 'stress-testing':
      return <StressTestingView />;
    case 'uncertainty':
      return <UncertaintyMapView />;
    case 'reports':
      return <DecisionReportsView />;
    case 'experiment-lab':
      return <ExperimentLabView />;
    case 'system-status':
      return <SystemStatusView />;
    default:
      return <OverviewView />;
  }
}

export function App() {
  return (
    <NexusProvider>
      <SidebarLayout>
        <NexusViewRouter />
      </SidebarLayout>
    </NexusProvider>
  );
}

export default App;
