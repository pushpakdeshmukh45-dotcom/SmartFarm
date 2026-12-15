import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HomePage from './components/HomePage';
import CropRecommendationPage from './components/CropRecommendationPage';
import SoilAnalysisPage from './components/SoilAnalysisPage';
import FertilizerPage from './components/FertilizerPage';
import CropCarePage from './components/CropCarePage';
import MarketPage from './components/MarketPage';
import HistoryPage from './components/HistoryPage';
import AboutPage from './components/AboutPage';
import { ModelMetrics, PageId } from './types';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('home');
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);

  useEffect(() => {
    fetch('/api/model-metrics')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && data.metrics) {
          setMetrics(data.metrics);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBF9] text-[#16231C]">
      <Navbar activePage={activePage} onNavigate={setActivePage} />

      <main className="flex-1">
        {activePage === 'home' && (
          <HomePage onNavigate={setActivePage} modelAccuracy={metrics?.accuracy} />
        )}
        {activePage === 'crop' && <CropRecommendationPage />}
        {activePage === 'soil' && <SoilAnalysisPage />}
        {activePage === 'fertilizer' && <FertilizerPage />}
        {activePage === 'crop-care' && <CropCarePage />}
        {activePage === 'market' && <MarketPage />}
        {activePage === 'history' && <HistoryPage onNavigate={setActivePage} />}
        {activePage === 'about' && <AboutPage metrics={metrics} />}
      </main>

      <footer className="bg-white border-t border-[#E2E9E4] mt-auto">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#46574D]">
          <div className="space-y-1">
            <div className="font-display text-sm font-bold text-[#16231C]">
              SmartFarm — AI &amp; ML Based Smart Farming Assistance System
            </div>
            <p>
              Academic Mini Project · Random Forest Classification, Rule-Based Agronomy &amp; SQLite
              Record Keeping
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setActivePage('crop')}
              className="hover:text-[#16231C] underline-offset-4 hover:underline"
            >
              Crop Advisor
            </button>
            <button
              type="button"
              onClick={() => setActivePage('soil')}
              className="hover:text-[#16231C] underline-offset-4 hover:underline"
            >
              Soil Analysis
            </button>
            <button
              type="button"
              onClick={() => setActivePage('history')}
              className="hover:text-[#16231C] underline-offset-4 hover:underline"
            >
              My History
            </button>
            <button
              type="button"
              onClick={() => setActivePage('about')}
              className="hover:text-[#16231C] underline-offset-4 hover:underline"
            >
              Documentation &amp; ZIP
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
