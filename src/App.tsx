import { Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { hydrateDatasets } from './data/store';
import { Layout } from './components/Layout';
import { ModeProvider } from './state/mode';
import Home from './pages/Home';
import Problem from './pages/Problem';
import System from './pages/System';
import GroundTruth from './pages/GroundTruth';
import Runs from './pages/Runs';
import RunDetail from './pages/RunDetail';
import Reviewers from './pages/Reviewers';
import Pipeline from './pages/Pipeline';
import Gates from './pages/Gates';
import Adversary from './pages/Adversary';
import Registry from './pages/Registry';
import Monitoring from './pages/Monitoring';
import Results from './pages/Results';
import Spend from './pages/Spend';
import Governance from './pages/Governance';
import Provenance from './pages/Provenance';
import Tour from './pages/Tour';
import NotFound from './pages/NotFound';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  useEffect(() => {
    void hydrateDatasets();
  }, []);

  return (
    <ModeProvider>
      <ScrollToTop />
      <Routes>
        <Route path="/tour" element={<Tour />} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="/problem" element={<Problem />} />
          <Route path="/system" element={<System />} />
          <Route path="/ground-truth" element={<GroundTruth />} />
          <Route path="/runs" element={<Runs />} />
          <Route path="/runs/:id" element={<RunDetail />} />
          <Route path="/reviewers" element={<Reviewers />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="/gates" element={<Gates />} />
          <Route path="/adversary" element={<Adversary />} />
          <Route path="/registry" element={<Registry />} />
          <Route path="/monitoring" element={<Monitoring />} />
          <Route path="/results" element={<Results />} />
          <Route path="/spend" element={<Spend />} />
          <Route path="/governance" element={<Governance />} />
          <Route path="/provenance" element={<Provenance />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ModeProvider>
  );
}
