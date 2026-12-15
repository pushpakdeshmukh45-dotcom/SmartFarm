import { useState, FormEvent } from 'react';
import { Sprout, AlertCircle, CheckCircle2, Info, RotateCcw } from 'lucide-react';
import { RecommendationResponse } from '../types';

const SOIL_TYPES = ['Black Soil', 'Red Soil', 'Sandy Soil', 'Clay Soil', 'Loamy Soil'];
const WATER_LEVELS = ['Low', 'Medium', 'High'];
const SEASONS = ['Kharif', 'Rabi', 'Zaid'];
const FARMING_TYPES = ['Rainfed', 'Irrigated'];
const FERTILITY_OPTIONS = [
  { value: 'Low', label: 'Poor / Exhausted Soil (Low yield recently, no manure)' },
  { value: 'Average', label: 'Average / Normal Field (Standard previous harvest)' },
  { value: 'Rich', label: 'Rich / Well-Manured (Compost or legume crop grown recently)' },
];
const STATES = [
  'Madhya Pradesh',
  'Maharashtra',
  'Rajasthan',
  'Uttar Pradesh',
  'Gujarat',
  'Punjab',
  'Haryana',
  'Karnataka',
  'Other',
];

const PRESETS = [
  {
    label: 'MP Kharif (No Lab Test)',
    knowsSoilValues: false,
    values: {
      fertilityLevel: 'Average',
      nitrogen: '42',
      phosphorus: '45',
      potassium: '58',
      ph: '7.4',
      temperature: '',
      rainfall: '',
      humidity: '',
      soilType: 'Black Soil',
      waterAvailability: 'Medium',
      season: 'Kharif',
      farmingType: 'Rainfed',
      state: 'Madhya Pradesh',
    },
  },
  {
    label: 'Punjab Rabi Wheat (Lab Test)',
    knowsSoilValues: true,
    values: {
      fertilityLevel: 'Average',
      nitrogen: '105',
      phosphorus: '52',
      potassium: '46',
      ph: '7.1',
      temperature: '17',
      rainfall: '55',
      humidity: '58',
      soilType: 'Loamy Soil',
      waterAvailability: 'High',
      season: 'Rabi',
      farmingType: 'Irrigated',
      state: 'Punjab',
    },
  },
  {
    label: 'Rajasthan Dryland (No Lab Test)',
    knowsSoilValues: false,
    values: {
      fertilityLevel: 'Low',
      nitrogen: '20',
      phosphorus: '20',
      potassium: '21',
      ph: '7.1',
      temperature: '33',
      rainfall: '40',
      humidity: '',
      soilType: 'Sandy Soil',
      waterAvailability: 'Low',
      season: 'Kharif',
      farmingType: 'Rainfed',
      state: 'Rajasthan',
    },
  },
  {
    label: 'Gujarat Cotton (Lab Test)',
    knowsSoilValues: true,
    values: {
      fertilityLevel: 'Rich',
      nitrogen: '120',
      phosphorus: '50',
      potassium: '25',
      ph: '7.2',
      temperature: '28',
      rainfall: '78',
      humidity: '76',
      soilType: 'Black Soil',
      waterAvailability: 'Medium',
      season: 'Kharif',
      farmingType: 'Irrigated',
      state: 'Gujarat',
    },
  },
];

export default function CropRecommendationPage() {
  const [knowsSoilValues, setKnowsSoilValues] = useState(false);
  const [form, setForm] = useState(PRESETS[0].values);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RecommendationResponse | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (knowsSoilValues) {
      const nums = [
        { name: 'Nitrogen (N)', val: Number(form.nitrogen), min: 0, max: 250 },
        { name: 'Phosphorus (P)', val: Number(form.phosphorus), min: 0, max: 200 },
        { name: 'Potassium (K)', val: Number(form.potassium), min: 0, max: 250 },
        { name: 'Soil pH', val: Number(form.ph), min: 3.5, max: 9.5 },
      ];
      for (const item of nums) {
        if (Number.isNaN(item.val) || !Number.isFinite(item.val)) {
          setError(`Please enter a valid number for ${item.name}, or switch to "I Don't Know Soil Test Values".`);
          return;
        }
        if (item.val < item.min || item.val > item.max) {
          setError(`${item.name} must be between ${item.min} and ${item.max}.`);
          return;
        }
      }
    }

    if (form.temperature.trim() !== '') {
      const t = Number(form.temperature);
      if (Number.isNaN(t) || t < -5 || t > 50) {
        setError('Temperature must be between -5°C and 50°C, or left blank to estimate from season.');
        return;
      }
    }
    if (form.rainfall.trim() !== '') {
      const r = Number(form.rainfall);
      if (Number.isNaN(r) || r < 0 || r > 600) {
        setError('Rainfall must be between 0 and 600 mm, or left blank to estimate from season & water.');
        return;
      }
    }
    if (form.humidity.trim() !== '') {
      const hum = Number(form.humidity);
      if (Number.isNaN(hum) || hum < 5 || hum > 100) {
        setError('Relative Humidity must be between 5% and 100%, or left blank to auto-estimate.');
        return;
      }
    }

    setLoading(true);
    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          knowsSoilValues,
          fertilityLevel: form.fertilityLevel,
          nitrogen: knowsSoilValues ? Number(form.nitrogen) : undefined,
          phosphorus: knowsSoilValues ? Number(form.phosphorus) : undefined,
          potassium: knowsSoilValues ? Number(form.potassium) : undefined,
          ph: knowsSoilValues ? Number(form.ph) : undefined,
          temperature: form.temperature.trim() === '' ? undefined : Number(form.temperature),
          rainfall: form.rainfall.trim() === '' ? undefined : Number(form.rainfall),
          humidity: form.humidity.trim() === '' ? undefined : Number(form.humidity),
          soilType: form.soilType,
          waterAvailability: form.waterAvailability,
          season: form.season,
          farmingType: form.farmingType,
          state: form.state,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Failed to get crop recommendation.');
        setResult(null);
        return;
      }
      setResult(data.recommendation);
      setSavedId(data.recordId ?? null);
    } catch {
      setError('Network error while connecting to the SmartFarm prediction API.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      fertilityLevel: 'Average',
      nitrogen: '',
      phosphorus: '',
      potassium: '',
      ph: '',
      temperature: '',
      rainfall: '',
      humidity: '',
      soilType: 'Black Soil',
      waterAvailability: 'Medium',
      season: 'Kharif',
      farmingType: 'Rainfed',
      state: 'Madhya Pradesh',
    });
    setResult(null);
    setError(null);
    setSavedId(null);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-semibold text-[#166534]">Module 1 · Machine Learning + Rule Engine</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#16231C]">
          Smart Crop Recommendation
        </h1>
        <p className="text-sm sm:text-base text-[#46574D]">
          Don&apos;t know your exact lab N, P, K, or pH values? Choose the quick field-estimation
          mode using your Soil Type and observed field fertility—or enter Soil Health Card readings if
          you have them. Results also include recommended fertilizers and key pest/disease medicines.
        </p>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#46574D] mr-1">Load example:</span>
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setKnowsSoilValues(preset.knowsSoilValues);
              setForm(preset.values);
              setError(null);
            }}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D4DFD7] bg-white hover:bg-[#F2F6F3] text-[#16231C] transition-colors whitespace-nowrap shrink-0"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#E2E9E4] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#16231C]">
              Field &amp; Soil Inputs
            </h2>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#46574D] hover:text-[#16231C]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Soil Test Knowledge Toggle */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[#16231C] block">
              Do you know your field&apos;s N, P, K &amp; pH lab values?
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F6F3] border border-[#E2E9E4] rounded-lg">
              <button
                type="button"
                onClick={() => setKnowsSoilValues(false)}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors ${
                  !knowsSoilValues
                    ? 'bg-white text-[#166534] shadow-xs'
                    : 'text-[#46574D] hover:text-[#16231C]'
                }`}
              >
                No — Estimate from Soil
              </button>
              <button
                type="button"
                onClick={() => setKnowsSoilValues(true)}
                className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors ${
                  knowsSoilValues
                    ? 'bg-white text-[#166534] shadow-xs'
                    : 'text-[#46574D] hover:text-[#16231C]'
                }`}
              >
                Yes — Enter Lab Values
              </button>
            </div>
          </div>

          {/* Primary Soil & Farm Conditions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#16231C]">Soil Type</span>
              <select
                value={form.soilType}
                onChange={(e) => setForm({ ...form, soilType: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
              >
                {SOIL_TYPES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#16231C]">Water Availability</span>
              <select
                value={form.waterAvailability}
                onChange={(e) => setForm({ ...form, waterAvailability: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
              >
                {WATER_LEVELS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#16231C]">Season</span>
              <select
                value={form.season}
                onChange={(e) => setForm({ ...form, season: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
              >
                {SEASONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#16231C]">Farming Type</span>
              <select
                value={form.farmingType}
                onChange={(e) => setForm({ ...form, farmingType: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
              >
                {FARMING_TYPES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-semibold text-[#16231C]">State / Region</span>
              <select
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
              >
                {STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Conditional: Either Observed Field Fertility OR Exact N-P-K-pH */}
          {!knowsSoilValues ? (
            <div className="p-4 rounded-lg bg-[#FAFBF9] border border-[#E2E9E4] space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#16231C]">
                  Observed Field Fertility / Crop History
                </span>
                <select
                  value={form.fertilityLevel}
                  onChange={(e) => setForm({ ...form, fertilityLevel: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-white focus:outline-none focus:border-[#166534]"
                >
                  {FERTILITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-xs text-[#46574D]">
                SmartFarm will estimate baseline Nitrogen, Phosphorus, Potassium, and Soil pH from
                your selected Soil Type and fertility condition.
              </p>
            </div>
          ) : (
            <div className="pt-2 border-t border-[#E2E9E4] grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  placeholder="e.g. 40"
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
                  placeholder="e.g. 55"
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
                  placeholder="e.g. 42"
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
                  placeholder="e.g. 6.8"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534] tabular-nums"
                />
              </label>
            </div>
          )}

          {/* Optional Weather Details */}
          <div className="pt-2 border-t border-[#E2E9E4] grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#16231C]">Temp °C (Opt.)</span>
              <input
                type="number"
                step="0.1"
                min="-5"
                max="50"
                value={form.temperature}
                onChange={(e) => setForm({ ...form, temperature: e.target.value })}
                placeholder="Auto"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534] tabular-nums"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#16231C]">Rainfall mm (Opt.)</span>
              <input
                type="number"
                step="0.1"
                min="0"
                max="600"
                value={form.rainfall}
                onChange={(e) => setForm({ ...form, rainfall: e.target.value })}
                placeholder="Auto"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534] tabular-nums"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#16231C]">Humidity % (Opt.)</span>
              <input
                type="number"
                step="1"
                min="5"
                max="100"
                value={form.humidity}
                onChange={(e) => setForm({ ...form, humidity: e.target.value })}
                placeholder="Auto"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534] tabular-nums"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-lg bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 text-white text-sm font-semibold transition-colors duration-150"
          >
            {loading ? 'Analyzing & Predicting...' : 'Predict & Rank Suitable Crops'}
          </button>
        </form>

        {/* Results Panel */}
        <div className="lg:col-span-7 space-y-6">
          {!result && !loading && (
            <div className="bg-white border border-[#E2E9E4] rounded-xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#F2F6F3] text-[#166534] flex items-center justify-center mx-auto">
                <Sprout className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="font-display text-xl font-semibold text-[#16231C]">
                Ready for Crop Prediction
              </h2>
              <p className="text-sm text-[#46574D] max-w-md mx-auto">
                Just select your Soil Type, Water Availability, Season, and State—no lab report
                required—or enter lab N-P-K numbers if available.
              </p>
            </div>
          )}

          {result && (
            <>
              <div className="bg-[#F2F6F3] border border-[#E2E9E4] rounded-xl p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#166534]">
                    Hybrid ML + Rule Engine Summary
                  </span>
                  {savedId !== null && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#166534]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Saved to History (Record #{savedId})</span>
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#16231C] leading-relaxed">{result.ruleEngineNote}</p>
                {result.inputs.nutrientsEstimated && (
                  <p className="text-xs text-[#166534] font-medium">
                    Estimated Soil Baseline Used: N = {result.inputs.nitrogen}, P ={' '}
                    {result.inputs.phosphorus}, K = {result.inputs.potassium}, pH ={' '}
                    {result.inputs.ph} ({result.inputs.soilType}, {result.inputs.fertilityLevel}{' '}
                    fertility).
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#46574D] pt-1">
                  <span>
                    Raw ML Top Class:{' '}
                    <strong className="text-[#16231C]">{result.mlPredictedCrop}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Temp {result.inputs.temperature}°C · Rain {result.inputs.rainfall} mm · Humidity{' '}
                    {result.inputs.humidityUsed}%
                  </span>
                </div>
              </div>

              {/* Top 3 Recommendations */}
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold text-[#16231C]">
                  Top 3 Crop Recommendations
                </h2>

                {result.topRecommendations.map((crop, index) => (
                  <article
                    key={crop.crop}
                    className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E9E4] pb-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-[#46574D]">
                          <span className="font-semibold text-[#166534]">Rank #{index + 1}</span>
                          <span aria-hidden="true">·</span>
                          <span>{crop.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="italic">{crop.botanicalName}</span>
                        </div>
                        <h3 className="font-display text-2xl font-bold text-[#16231C]">
                          {crop.crop}
                        </h3>
                      </div>

                      <div className="text-right">
                        <div className="text-xs text-[#46574D]">Combined Suitability</div>
                        <div className="font-mono text-2xl font-bold text-[#166534] tabular-nums">
                          {crop.suitabilityScore}%
                        </div>
                        <div className="text-[11px] font-mono text-[#46574D] tabular-nums">
                          ML {crop.mlProbability.toFixed(1)}% · Rules {crop.ruleScore}/100
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                      <div>
                        <div className="text-xs text-[#46574D]">Suitable Season</div>
                        <div className="font-medium text-[#16231C]">{crop.seasons.join(', ')}</div>
                      </div>
                      <div>
                        <div className="text-xs text-[#46574D]">Water Requirement</div>
                        <div className="font-medium text-[#16231C]">{crop.waterRequirement}</div>
                      </div>
                      <div>
                        <div className="text-xs text-[#46574D]">Growing Duration</div>
                        <div className="font-medium text-[#16231C] tabular-nums">
                          {crop.durationDays}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-xs font-semibold text-[#166534]">Why It Is Recommended</h4>
                      <ul className="space-y-1 text-sm text-[#16231C] list-disc pl-5">
                        {crop.reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Best Fertilizers & Key Medicines Summary */}
                    {crop.bestFertilizers && (
                      <div className="bg-[#F2F6F3] border border-[#E2E9E4] rounded-lg p-4 space-y-2 text-xs sm:text-sm">
                        <div className="font-semibold text-[#166534]">
                          Recommended Fertilizers for {crop.crop}
                        </div>
                        <ul className="list-disc pl-5 space-y-1 text-[#16231C]">
                          {crop.bestFertilizers.primaryFertilizers.map((f, idx) => (
                            <li key={idx}>{f}</li>
                          ))}
                        </ul>
                        <p className="text-xs text-[#46574D]">
                          <strong>Schedule: </strong>
                          {crop.bestFertilizers.indicativeSchedule}
                        </p>
                      </div>
                    )}

                    {crop.keyMedicines && crop.keyMedicines.length > 0 && (
                      <div className="bg-[#FAFBF9] border border-[#E2E9E4] rounded-lg p-4 space-y-1.5 text-xs sm:text-sm">
                        <div className="font-semibold text-[#16231C]">
                          Key Disease &amp; Pest Medicines (see Crop Care Guide for full list)
                        </div>
                        <ul className="list-disc pl-5 space-y-1 text-[#46574D]">
                          {crop.keyMedicines.map((km, idx) => (
                            <li key={idx}>
                              <strong className="text-[#16231C]">{km.target}:</strong>{' '}
                              {km.medicine}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="bg-[#FAFBF9] border border-[#E2E9E4] rounded-lg p-3.5 text-sm text-[#46574D]">
                      <strong className="text-[#16231C]">Basic Cultivation: </strong>
                      {crop.cultivationSummary}
                    </div>

                    {crop.limitations.length > 0 && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 space-y-1">
                        <div className="text-xs font-semibold text-amber-900">
                          Conditions &amp; Limitations to Check
                        </div>
                        <ul className="space-y-1 text-xs text-amber-900 list-disc pl-4">
                          {crop.limitations.map((lim, i) => (
                            <li key={i}>{lim}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </article>
                ))}
              </div>

              {result.alternativeCrops.length > 0 && (
                <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-3">
                  <h3 className="font-display text-base font-semibold text-[#16231C]">
                    Alternative Crops to Consider
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {result.alternativeCrops.map((alt) => (
                      <div
                        key={alt.crop}
                        className="p-4 rounded-lg bg-[#FAFBF9] border border-[#E2E9E4] space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#16231C]">{alt.crop}</span>
                          <span className="font-mono text-sm font-semibold text-[#166534] tabular-nums">
                            {alt.suitabilityScore}%
                          </span>
                        </div>
                        <p className="text-xs text-[#46574D]">
                          {alt.seasons.join('/')} · {alt.waterRequirement} water · {alt.durationDays}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white border border-[#E2E9E4] rounded-xl p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#16231C]">
                  <Info className="w-4 h-4 text-[#166534]" aria-hidden="true" />
                  <span>Scope &amp; Model Transparency Notes</span>
                </div>
                <ul className="space-y-1 text-xs text-[#46574D] list-disc pl-5">
                  {result.generalLimitations.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
