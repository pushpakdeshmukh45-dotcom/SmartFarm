import { useState, FormEvent } from 'react';
import { FlaskConical, AlertCircle, CheckCircle2 } from 'lucide-react';
import { saveSoilHistory } from '../data/smartfarmData';
import { analyzeSoilWithGemini } from '../services/smartfarmAi';
import { SoilAnalysisResult } from '../types';

const SOIL_TYPES = ['Black Soil', 'Red Soil', 'Sandy Soil', 'Clay Soil', 'Loamy Soil'];
const FERTILITY_OPTIONS = [
  { value: 'Low', label: 'Poor / Exhausted Soil (Low recent yield, no manure)' },
  { value: 'Average', label: 'Average / Normal Field' },
  { value: 'Rich', label: 'Rich / Recently Manured or Legume-Rotated' },
];

export default function SoilAnalysisPage() {
  const [knowsSoilValues, setKnowsSoilValues] = useState(false);
  const [form, setForm] = useState({
    fertilityLevel: 'Average',
    nitrogen: '32',
    phosphorus: '24',
    potassium: '45',
    ph: '6.4',
    soilType: 'Black Soil',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SoilAnalysisResult | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (knowsSoilValues) {
      const n = Number(form.nitrogen);
      const p = Number(form.phosphorus);
      const k = Number(form.potassium);
      const ph = Number(form.ph);
      if ([n, p, k, ph].some((v) => Number.isNaN(v) || !Number.isFinite(v))) {
        setError('Please enter valid numeric values for N, P, K, and Soil pH.');
        return;
      }
      if (n < 0 || n > 250 || k < 0 || k > 250) {
        setError('Nitrogen and Potassium must be between 0 and 250 kg/ha.');
        return;
      }
      if (p < 0 || p > 200) {
        setError('Phosphorus must be between 0 and 200 kg/ha.');
        return;
      }
      if (ph < 3.5 || ph > 9.5) {
        setError('Soil pH must be between 3.5 and 9.5.');
        return;
      }
    }

    setLoading(true);
    try {
      const analysis = await analyzeSoilWithGemini({
        knowsSoilValues,
        fertilityLevel: form.fertilityLevel,
        nitrogen: knowsSoilValues ? Number(form.nitrogen) : undefined,
        phosphorus: knowsSoilValues ? Number(form.phosphorus) : undefined,
        potassium: knowsSoilValues ? Number(form.potassium) : undefined,
        ph: knowsSoilValues ? Number(form.ph) : undefined,
        soilType: form.soilType,
      });
      const recordId = saveSoilHistory(analysis);
      setResult(analysis);
      setSavedId(recordId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to analyze soil parameters with Gemini AI.'
      );
    } finally {
      setLoading(false);
    }
  };

  const statusTone = (status: string) => {
    if (status === 'Low' || status === 'Acidic' || status === 'Alkaline' || status === 'Needs Attention') {
      return 'text-amber-800 bg-amber-50 border-amber-200';
    }
    if (status === 'High' || status === 'Good' || status === 'Neutral' || status === 'Medium') {
      return 'text-[#166534] bg-[#F2F6F3] border-[#D4DFD7]';
    }
    return 'text-[#16231C] bg-[#FAFBF9] border-[#E2E9E4]';
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-semibold text-[#166534]">Module 2 · Soil Interpretation</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#16231C]">
          Soil Health Analysis
        </h1>
        <p className="text-sm sm:text-base text-[#46574D]">
          Analyze soil health either by estimating nutrient status directly from your Soil Type and
          field condition, or by entering Soil Health Card laboratory numbers.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#16231C] border-b border-[#E2E9E4] pb-3">
            Soil Information
          </h2>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[#16231C] block">
              Do you have soil lab values?
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F6F3] border border-[#E2E9E4] rounded-lg">
              <button
                type="button"
                onClick={() => setKnowsSoilValues(false)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  !knowsSoilValues
                    ? 'bg-white text-[#166534] shadow-xs'
                    : 'text-[#46574D] hover:text-[#16231C]'
                }`}
              >
                No — Estimate
              </button>
              <button
                type="button"
                onClick={() => setKnowsSoilValues(true)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  knowsSoilValues
                    ? 'bg-white text-[#166534] shadow-xs'
                    : 'text-[#46574D] hover:text-[#16231C]'
                }`}
              >
                Yes — Enter Values
              </button>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#16231C]">Soil Type</span>
            <select
              value={form.soilType}
              onChange={(e) => setForm({ ...form, soilType: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
            >
              {SOIL_TYPES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>

          {!knowsSoilValues ? (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#16231C]">Observed Field Fertility</span>
              <select
                value={form.fertilityLevel}
                onChange={(e) => setForm({ ...form, fertilityLevel: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
              >
                {FERTILITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#16231C]">Nitrogen (N) kg/ha</span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="250"
                  required
                  value={form.nitrogen}
                  onChange={(e) => setForm({ ...form, nitrogen: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534] tabular-nums"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#16231C]">Phosphorus (P) kg/ha</span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="200"
                  required
                  value={form.phosphorus}
                  onChange={(e) => setForm({ ...form, phosphorus: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534] tabular-nums"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#16231C]">Potassium (K) kg/ha</span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  max="250"
                  required
                  value={form.potassium}
                  onChange={(e) => setForm({ ...form, potassium: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534] tabular-nums"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#16231C]">Soil pH (3.5–9.5)</span>
                <input
                  type="number"
                  step="0.1"
                  min="3.5"
                  max="9.5"
                  required
                  value={form.ph}
                  onChange={(e) => setForm({ ...form, ph: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534] tabular-nums"
                />
              </label>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-lg bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {loading ? 'Evaluating Soil...' : 'Analyze Soil Health'}
          </button>
        </form>

        <div className="lg:col-span-8 space-y-6">
          {!result && (
            <div className="bg-white border border-[#E2E9E4] rounded-xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#F2F6F3] text-[#166534] flex items-center justify-center mx-auto">
                <FlaskConical className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-xl font-semibold text-[#16231C]">
                Soil Health Report Preview
              </h2>
              <p className="text-sm text-[#46574D] max-w-md mx-auto">
                Select your Soil Type and field condition (or enter lab numbers) to view nutrient
                threshold interpretations, deficiency risks, and improvement practices.
              </p>
            </div>
          )}

          {result && (
            <>
              <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E9E4] pb-4">
                  <div>
                    <div className="text-xs text-[#46574D]">
                      Soil Type: <strong className="text-[#16231C]">{result.inputs.soilType}</strong>
                      {savedId !== null && (
                        <>
                          <span className="mx-2" aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#166534]">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Saved Record #{savedId}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#16231C] mt-1">
                      Overall Soil Health: {result.overallStatus}
                    </h2>
                  </div>
                  <span
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${statusTone(
                      result.overallStatus
                    )}`}
                  >
                    Status: {result.overallStatus}
                  </span>
                </div>

                <p className="text-sm text-[#16231C] leading-relaxed">{result.summary}</p>
                <p className="text-sm text-[#46574D] leading-relaxed">
                  <strong className="text-[#16231C]">Soil Texture Profile: </strong>
                  {result.soilTypeCharacteristics}
                </p>
              </div>

              <div className="bg-white border border-[#E2E9E4] rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E2E9E4]">
                  <h3 className="font-display text-base font-semibold text-[#16231C]">
                    Nutrient Level Interpretation
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FAFBF9] border-b border-[#E2E9E4] text-xs font-semibold text-[#46574D]">
                      <tr>
                        <th className="px-6 py-3">Parameter</th>
                        <th className="px-6 py-3">Value</th>
                        <th className="px-6 py-3">Classification</th>
                        <th className="px-6 py-3">Reference</th>
                        <th className="px-6 py-3">Interpretation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E9E4]">
                      {result.nutrients.map((row) => (
                        <tr key={row.nutrient}>
                          <td className="px-6 py-3.5 font-medium text-[#16231C]">{row.nutrient}</td>
                          <td className="px-6 py-3.5 font-mono tabular-nums text-[#16231C]">
                            {row.value}
                          </td>
                          <td className="px-6 py-3.5 font-semibold text-[#166534]">{row.status}</td>
                          <td className="px-6 py-3.5 text-xs text-[#46574D]">{row.referenceRange}</td>
                          <td className="px-6 py-3.5 text-[#46574D]">{row.interpretation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-3">
                  <h3 className="font-display text-base font-semibold text-[#16231C]">
                    Possible Nutrient Deficiencies
                  </h3>
                  {result.deficiencies.length === 0 ? (
                    <p className="text-sm text-[#166534]">
                      No major N, P, K, or pH deficits flagged against indicative reference ranges.
                    </p>
                  ) : (
                    <ul className="space-y-2 text-sm text-[#46574D] list-disc pl-5">
                      {result.deficiencies.map((d, idx) => (
                        <li key={idx}>{d}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-3">
                  <h3 className="font-display text-base font-semibold text-[#16231C]">
                    Soil Improvement Suggestions
                  </h3>
                  <ul className="space-y-2 text-sm text-[#46574D] list-disc pl-5">
                    {result.improvementSuggestions.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 leading-relaxed">
                {result.disclaimer}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
