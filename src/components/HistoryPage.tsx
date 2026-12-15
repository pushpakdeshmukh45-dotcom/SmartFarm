import { useEffect, useState } from 'react';
import { Trash2, Eye, X, History, AlertCircle } from 'lucide-react';
import {
  PageId,
  RecommendationHistoryRow,
  RecommendationResponse,
  SoilAnalysisResult,
  SoilHistoryRow,
} from '../types';

interface HistoryPageProps {
  onNavigate: (page: PageId) => void;
}

export default function HistoryPage({ onNavigate }: HistoryPageProps) {
  const [tab, setTab] = useState<'recommendations' | 'soil'>('recommendations');
  const [recommendations, setRecommendations] = useState<RecommendationHistoryRow[]>([]);
  const [soilAnalyses, setSoilAnalyses] = useState<SoilHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedRec, setSelectedRec] = useState<{
    row: RecommendationHistoryRow;
    parsed: RecommendationResponse | null;
  } | null>(null);

  const [selectedSoil, setSelectedSoil] = useState<{
    row: SoilHistoryRow;
    parsed: SoilAnalysisResult | null;
  } | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/history');
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Failed to load history.');
        return;
      }
      setRecommendations(data.recommendations || []);
      setSoilAnalyses(data.soilAnalyses || []);
    } catch {
      setError('Network error while fetching SQLite history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const deleteRec = async (id: number) => {
    try {
      const res = await fetch(`/api/history/recommendations/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        setRecommendations((prev) => prev.filter((r) => r.id !== id));
        if (selectedRec?.row.id === id) setSelectedRec(null);
      }
    } catch {
      setError('Failed to delete recommendation record.');
    }
  };

  const deleteSoil = async (id: number) => {
    try {
      const res = await fetch(`/api/history/soil/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.ok) {
        setSoilAnalyses((prev) => prev.filter((s) => s.id !== id));
        if (selectedSoil?.row.id === id) setSelectedSoil(null);
      }
    } catch {
      setError('Failed to delete soil analysis record.');
    }
  };

  const openRecDetails = (row: RecommendationHistoryRow) => {
    let parsed: RecommendationResponse | null = null;
    try {
      parsed = JSON.parse(row.details_json) as RecommendationResponse;
    } catch {
      parsed = null;
    }
    setSelectedRec({ row, parsed });
  };

  const openSoilDetails = (row: SoilHistoryRow) => {
    let parsed: SoilAnalysisResult | null = null;
    try {
      parsed = JSON.parse(row.details_json) as SoilAnalysisResult;
    } catch {
      parsed = null;
    }
    setSelectedSoil({ row, parsed });
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[#166534]">Module 6 · SQLite Persistence</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#16231C]">
            My Farming History
          </h1>
          <p className="text-sm sm:text-base text-[#46574D]">
            All crop recommendations and soil health assessments are stored persistently in SQLite
            (<code className="font-mono text-xs">smartfarm.db</code>) across sessions and server restarts.
          </p>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="inline-flex items-center p-1 bg-[#F2F6F3] border border-[#E2E9E4] rounded-lg">
          <button
            type="button"
            onClick={() => setTab('recommendations')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === 'recommendations'
                ? 'bg-white text-[#16231C] shadow-xs'
                : 'text-[#46574D] hover:text-[#16231C]'
            }`}
          >
            Crop Recommendations ({recommendations.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('soil')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === 'soil'
                ? 'bg-white text-[#16231C] shadow-xs'
                : 'text-[#46574D] hover:text-[#16231C]'
            }`}
          >
            Soil Analyses ({soilAnalyses.length})
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#E2E9E4] rounded-xl p-10 text-center text-sm text-[#46574D]">
          Loading saved records from SQLite...
        </div>
      ) : tab === 'recommendations' ? (
        recommendations.length === 0 ? (
          <div className="bg-white border border-[#E2E9E4] rounded-xl p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#F2F6F3] text-[#166534] flex items-center justify-center mx-auto">
              <History className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-semibold text-[#16231C]">
              No Crop Recommendations Saved Yet
            </h2>
            <p className="text-sm text-[#46574D] max-w-md mx-auto">
              Submit soil and climate parameters in the Crop Recommendation module to log your first
              prediction.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('crop')}
              className="inline-flex items-center px-5 py-2.5 rounded-lg bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D]"
            >
              Run First Prediction
            </button>
          </div>
        ) : (
          <div className="bg-white border border-[#E2E9E4] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAFBF9] border-b border-[#E2E9E4] text-xs font-semibold text-[#46574D]">
                  <tr>
                    <th className="px-5 py-3">Date (UTC)</th>
                    <th className="px-5 py-3">Recommended Crop</th>
                    <th className="px-5 py-3">ML Class</th>
                    <th className="px-5 py-3 text-right">Score</th>
                    <th className="px-5 py-3">Inputs (N/P/K · pH)</th>
                    <th className="px-5 py-3">Context</th>
                    <th className="px-5 py-3">Alternatives</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E9E4]">
                  {recommendations.map((row) => (
                    <tr key={row.id} className="hover:bg-[#FAFBF9]">
                      <td className="px-5 py-3.5 font-mono text-xs text-[#46574D] tabular-nums whitespace-nowrap">
                        {row.created_at}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-[#16231C]">
                        {row.top_recommended_crop}
                      </td>
                      <td className="px-5 py-3.5 text-[#46574D]">{row.ml_predicted_crop}</td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#166534] tabular-nums">
                        {row.suitability_score}%
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#46574D] tabular-nums">
                        {row.nitrogen}/{row.phosphorus}/{row.potassium} · pH {row.ph}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#46574D]">
                        {row.season} · {row.soil_type} · {row.state}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#46574D]">
                        {row.alternative_crops || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openRecDetails(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D4DFD7] text-xs font-medium text-[#16231C] hover:bg-[#F2F6F3]"
                          >
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteRec(row.id)}
                            aria-label={`Delete recommendation ${row.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : soilAnalyses.length === 0 ? (
        <div className="bg-white border border-[#E2E9E4] rounded-xl p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#F2F6F3] text-[#166534] flex items-center justify-center mx-auto">
            <History className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-semibold text-[#16231C]">
            No Soil Analysis Records Saved Yet
          </h2>
          <p className="text-sm text-[#46574D] max-w-md mx-auto">
            Analyze your field’s N, P, K, and pH in the Soil Analysis module to save a soil health
            report.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('soil')}
            className="inline-flex items-center px-5 py-2.5 rounded-lg bg-[#166534] text-white text-sm font-semibold hover:bg-[#14532D]"
          >
            Analyze Soil Health
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E9E4] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAFBF9] border-b border-[#E2E9E4] text-xs font-semibold text-[#46574D]">
                <tr>
                  <th className="px-5 py-3">Date (UTC)</th>
                  <th className="px-5 py-3">Soil Type</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">N / P / K · pH</th>
                  <th className="px-5 py-3">Summary</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E9E4]">
                {soilAnalyses.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-5 py-3.5 font-mono text-xs text-[#46574D] tabular-nums whitespace-nowrap">
                      {row.created_at}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#16231C]">{row.soil_type}</td>
                    <td className="px-5 py-3.5 font-medium text-[#166534]">{row.overall_status}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#46574D] tabular-nums">
                      {row.nitrogen}/{row.phosphorus}/{row.potassium} · pH {row.ph}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#46574D] max-w-md truncate">
                      {row.summary}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openSoilDetails(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D4DFD7] text-xs font-medium text-[#16231C] hover:bg-[#F2F6F3]"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSoil(row.id)}
                          aria-label={`Delete soil record ${row.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detail Modal: Recommendation */}
      {selectedRec && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2E9E4] rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E2E9E4] pb-3">
              <div>
                <div className="text-xs text-[#46574D] font-mono">{selectedRec.row.created_at}</div>
                <h2 className="font-display text-xl font-bold text-[#16231C]">
                  Recommendation Record #{selectedRec.row.id}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRec(null)}
                aria-label="Close detail dialog"
                className="p-2 rounded-lg hover:bg-[#F2F6F3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedRec.parsed ? (
              <div className="space-y-4">
                <p className="text-sm text-[#16231C] bg-[#F2F6F3] p-4 rounded-lg">
                  {selectedRec.parsed.ruleEngineNote}
                </p>
                <div className="space-y-3">
                  {selectedRec.parsed.topRecommendations.map((c, idx) => (
                    <div
                      key={c.crop}
                      className="p-4 rounded-lg border border-[#E2E9E4] space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#16231C]">
                          #{idx + 1} {c.crop}
                        </span>
                        <span className="font-mono font-bold text-[#166534] tabular-nums">
                          {c.suitabilityScore}%
                        </span>
                      </div>
                      <ul className="text-xs text-[#46574D] list-disc pl-4 space-y-1">
                        {c.reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#46574D]">
                Top Recommended Crop: {selectedRec.row.top_recommended_crop} (
                {selectedRec.row.suitability_score}%)
              </p>
            )}
          </div>
        </div>
      )}

      {/* Detail Modal: Soil */}
      {selectedSoil && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2E9E4] rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#E2E9E4] pb-3">
              <div>
                <div className="text-xs text-[#46574D] font-mono">{selectedSoil.row.created_at}</div>
                <h2 className="font-display text-xl font-bold text-[#16231C]">
                  Soil Analysis #{selectedSoil.row.id} · {selectedSoil.row.soil_type}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSoil(null)}
                aria-label="Close detail dialog"
                className="p-2 rounded-lg hover:bg-[#F2F6F3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedSoil.parsed ? (
              <div className="space-y-4">
                <p className="text-sm text-[#16231C]">{selectedSoil.parsed.summary}</p>
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[#166534]">Suggestions</h3>
                  <ul className="text-sm text-[#46574D] list-disc pl-5 space-y-1">
                    {selectedSoil.parsed.improvementSuggestions.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#46574D]">{selectedSoil.row.summary}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
