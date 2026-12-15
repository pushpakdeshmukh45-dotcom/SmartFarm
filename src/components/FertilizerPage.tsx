import { useState, FormEvent } from 'react';
import { Leaf, AlertCircle, CheckCircle2 } from 'lucide-react';
import { FertilizerAdvisoryResult } from '../types';

const CROPS = [
  'Soybean',
  'Wheat',
  'Rice',
  'Maize',
  'Gram',
  'Cotton',
  'Mustard',
  'Pigeon Pea',
  'Groundnut',
  'Millets',
  'Lentil',
  'Sugarcane',
];

const SOIL_TYPES = ['Black Soil', 'Red Soil', 'Sandy Soil', 'Clay Soil', 'Loamy Soil'];
const FERTILITY_OPTIONS = [
  { value: 'Low', label: 'Poor / Exhausted Soil' },
  { value: 'Average', label: 'Average / Normal Field' },
  { value: 'Rich', label: 'Rich / Recently Manured' },
];

export default function FertilizerPage() {
  const [knowsNutrientLevels, setKnowsNutrientLevels] = useState(false);
  const [form, setForm] = useState({
    crop: 'Soybean',
    soilType: 'Black Soil',
    fertilityLevel: 'Average',
    nitrogen: '18',
    phosphorus: '30',
    potassium: '25',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<FertilizerAdvisoryResult | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (knowsNutrientLevels) {
      const n = Number(form.nitrogen);
      const p = Number(form.phosphorus);
      const k = Number(form.potassium);
      if ([n, p, k].some((v) => Number.isNaN(v) || !Number.isFinite(v))) {
        setError('Nitrogen, Phosphorus, and Potassium must be valid numbers.');
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch('/api/fertilizer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          knowsNutrientLevels,
          fertilityLevel: form.fertilityLevel,
          crop: form.crop,
          soilType: form.soilType,
          nitrogen: knowsNutrientLevels ? Number(form.nitrogen) : undefined,
          phosphorus: knowsNutrientLevels ? Number(form.phosphorus) : undefined,
          potassium: knowsNutrientLevels ? Number(form.potassium) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Unable to generate fertilizer guidance.');
        return;
      }
      setResult(data.advisory);
    } catch {
      setError('Network error while connecting to Fertilizer Advisory API.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-semibold text-[#166534]">Module 3 · Best Fertilizer Recommendations</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#16231C]">
          Fertilizer Advisory
        </h1>
        <p className="text-sm sm:text-base text-[#46574D]">
          Get the best crop-specific fertilizer plan (DAP, SSP, Neem-Coated Urea, MOP, Biofertilizers,
          and Micronutrients) along with timing schedules—even if you do not know your field&apos;s
          lab N-P-K readings.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#16231C] border-b border-[#E2E9E4] pb-3">
            Crop &amp; Soil Inputs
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

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#16231C]">Target Crop</span>
            <select
              value={form.crop}
              onChange={(e) => setForm({ ...form, crop: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
            >
              {CROPS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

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

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[#16231C] block">
              Do you know your N-P-K levels?
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F6F3] border border-[#E2E9E4] rounded-lg">
              <button
                type="button"
                onClick={() => setKnowsNutrientLevels(false)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  !knowsNutrientLevels
                    ? 'bg-white text-[#166534] shadow-xs'
                    : 'text-[#46574D] hover:text-[#16231C]'
                }`}
              >
                No — Estimate
              </button>
              <button
                type="button"
                onClick={() => setKnowsNutrientLevels(true)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  knowsNutrientLevels
                    ? 'bg-white text-[#166534] shadow-xs'
                    : 'text-[#46574D] hover:text-[#16231C]'
                }`}
              >
                Yes — Enter N-P-K
              </button>
            </div>
          </div>

          {!knowsNutrientLevels ? (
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
                <span className="text-xs font-semibold text-[#16231C]">Nitrogen (N) Level</span>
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
                <span className="text-xs font-semibold text-[#16231C]">Phosphorus (P) Level</span>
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
                <span className="text-xs font-semibold text-[#16231C]">Potassium (K) Level</span>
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
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-lg bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
          >
            {loading ? 'Generating Advisory...' : 'Recommend Best Fertilizers'}
          </button>
        </form>

        <div className="lg:col-span-8 space-y-6">
          {!result && (
            <div className="bg-white border border-[#E2E9E4] rounded-xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#F2F6F3] text-[#166534] flex items-center justify-center mx-auto">
                <Leaf className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-xl font-semibold text-[#16231C]">
                Fertilizer Plan Preview
              </h2>
              <p className="text-sm text-[#46574D] max-w-md mx-auto">
                Choose your crop and Soil Type to get SmartFarm&apos;s recommended fertilizer
                combination, biofertilizers, and split application schedule.
              </p>
            </div>
          )}

          {result && (
            <>
              {/* Best Recommended Fertilizers Hero Card */}
              <div className="bg-[#F2F6F3] border border-[#E2E9E4] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#166534]">
                      SmartFarm Best Fertilizer Plan
                    </div>
                    <h2 className="font-display text-2xl font-bold text-[#16231C] mt-0.5">
                      Recommended Fertilizers for {result.inputs.crop}
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>{result.inputs.soilType}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white border border-[#E2E9E4] rounded-lg p-4 space-y-2">
                    <div className="text-xs font-semibold text-[#166534]">
                      Primary Mineral Fertilizers
                    </div>
                    <ul className="space-y-1.5 text-sm text-[#16231C] list-disc pl-5">
                      {result.bestFertilizers.primaryFertilizers.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-white border border-[#E2E9E4] rounded-lg p-4 space-y-2">
                    <div className="text-xs font-semibold text-[#166534]">
                      Biofertilizers &amp; Organic Support
                    </div>
                    <ul className="space-y-1.5 text-sm text-[#16231C] list-disc pl-5">
                      {result.bestFertilizers.bioAndOrganic.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="bg-white border border-[#E2E9E4] rounded-lg p-4 space-y-1.5 text-sm">
                  <div>
                    <strong className="text-[#16231C]">Why This Combination Is Best: </strong>
                    <span className="text-[#46574D]">{result.bestFertilizers.whyBest}</span>
                  </div>
                  <div>
                    <strong className="text-[#16231C]">Application Timing: </strong>
                    <span className="text-[#46574D]">
                      {result.bestFertilizers.indicativeSchedule}
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-bold text-[#16231C]">
                  Nutrient Comparison &amp; Gap Check
                </h3>
                <p className="text-sm text-[#16231C] leading-relaxed">{result.explanation}</p>
                <p className="text-sm text-[#46574D]">
                  <strong className="text-[#16231C]">Crop Nutrient Biology: </strong>
                  {result.cropRequirements.nutrientNotes}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  {result.deficiencies.map((d) => (
                    <div
                      key={d.nutrient}
                      className="p-4 rounded-lg bg-[#FAFBF9] border border-[#E2E9E4] space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#16231C]">{d.nutrient}</span>
                        <span
                          className={`text-xs font-semibold ${
                            d.status === 'Deficient' ? 'text-amber-700' : 'text-[#166534]'
                          }`}
                        >
                          {d.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#46574D] leading-relaxed">{d.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-base font-semibold text-[#16231C]">
                  Nutrient Categories &amp; Purpose
                </h3>
                <div className="divide-y divide-[#E2E9E4]">
                  {result.suitableCategories.map((cat) => (
                    <div key={cat.category} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                      <div className="font-semibold text-sm text-[#166534]">{cat.category}</div>
                      <div className="text-sm text-[#16231C]">
                        <strong>Options: </strong>
                        {cat.examples}
                      </div>
                      <div className="text-xs text-[#46574D]">{cat.purpose}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-3">
                <h3 className="font-display text-base font-semibold text-[#16231C]">
                  Field Management Tips
                </h3>
                <ul className="space-y-2 text-sm text-[#46574D] list-disc pl-5">
                  {result.managementSuggestions.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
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
