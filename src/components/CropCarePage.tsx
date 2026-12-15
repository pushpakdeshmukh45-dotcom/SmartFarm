import { useEffect, useState } from 'react';
import { BookOpen, AlertCircle, ShieldAlert } from 'lucide-react';
import { CropProfile } from '../types';

const GUIDE_IMG = '/src/assets/images/agronomy_field_guide_1797354376872.jpg';

export default function CropCarePage() {
  const [crops, setCrops] = useState<CropProfile[]>([]);
  const [selectedName, setSelectedName] = useState<string>('Soybean');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/crops')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (!data.ok || !Array.isArray(data.crops)) {
          setError(data.error || 'Failed to load crop knowledge database.');
          return;
        }
        setCrops(data.crops);
        if (data.crops.length > 0 && !data.crops.some((c: CropProfile) => c.name === 'Soybean')) {
          setSelectedName(data.crops[0].name);
        }
      })
      .catch(() => {
        if (active) setError('Network error while loading crop care guide.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selected = crops.find((c) => c.name === selectedName) || crops[0];

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-[#E2E9E4] rounded-xl overflow-hidden">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-3">
          <p className="text-xs font-semibold text-[#166534]">Module 4 · Crop Protection &amp; Medicines</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#16231C]">
            Crop Care, Pest &amp; Disease Medicine Guide
          </h1>
          <p className="text-sm sm:text-base text-[#46574D]">
            Select any supported crop below to inspect growing conditions, common diseases, insect
            pests, preventive measures, and recommended agricultural medicines (fungicides,
            bactericides, and insecticides / bio-pesticides).
          </p>
        </div>
        <div className="lg:col-span-5 h-52 lg:h-auto bg-[#F2F6F3]">
          <img
            src={GUIDE_IMG}
            alt="Healthy green soybean and maize foliage with morning dew"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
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
          Loading crop knowledge records from SQLite...
        </div>
      ) : (
        selected && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              {crops.map((crop) => {
                const isActive = crop.name === selected.name;
                return (
                  <button
                    key={crop.name}
                    type="button"
                    onClick={() => setSelectedName(crop.name)}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#166534] border-[#166534] text-white'
                        : 'bg-white border-[#D4DFD7] text-[#16231C] hover:bg-[#F2F6F3]'
                    }`}
                  >
                    {crop.name}
                  </button>
                );
              })}
            </div>

            <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E9E4] pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#46574D]">
                    <BookOpen className="w-3.5 h-3.5 text-[#166534]" aria-hidden="true" />
                    <span>{selected.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="italic">{selected.botanicalName}</span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#16231C]">
                    {selected.name}
                  </h2>
                </div>
                <div className="text-sm text-[#46574D]">
                  Duration:{' '}
                  <strong className="font-mono tabular-nums text-[#16231C]">
                    {selected.durationDays}
                  </strong>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#16231C] leading-relaxed">
                {selected.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-2">
                <div className="p-4 rounded-lg bg-[#FAFBF9] border border-[#E2E9E4]">
                  <div className="text-xs text-[#46574D]">Suitable Season</div>
                  <div className="font-semibold text-sm text-[#16231C] mt-1">
                    {selected.seasons.join(', ')}
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-[#FAFBF9] border border-[#E2E9E4]">
                  <div className="text-xs text-[#46574D]">Soil Requirements</div>
                  <div className="font-semibold text-sm text-[#16231C] mt-1">
                    {selected.soilCompatibility.join(', ')}
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-[#FAFBF9] border border-[#E2E9E4]">
                  <div className="text-xs text-[#46574D]">Water Requirement</div>
                  <div className="font-semibold text-sm text-[#16231C] mt-1">
                    {selected.waterRequirement}
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-[#FAFBF9] border border-[#E2E9E4]">
                  <div className="text-xs text-[#46574D]">Optimal Soil pH</div>
                  <div className="font-mono font-semibold text-sm text-[#16231C] mt-1 tabular-nums">
                    {selected.phRange[0]} – {selected.phRange[1]}
                  </div>
                </div>
              </div>

              <div className="text-sm text-[#46574D]">
                <strong className="text-[#16231C]">Cultivation Practice: </strong>
                {selected.cultivationSummary}
              </div>
            </div>

            {/* Diseases & Recommended Medicines */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#16231C]">
                  Common Diseases &amp; Recommended Medicines
                </h3>
                <div className="divide-y divide-[#E2E9E4]">
                  {selected.commonDiseases.map((d) => (
                    <div key={d.name} className="py-4 first:pt-0 last:pb-0 space-y-2">
                      <div className="font-semibold text-sm text-[#16231C]">{d.name}</div>
                      <p className="text-xs sm:text-sm text-[#46574D]">
                        <strong className="text-[#16231C]">Symptoms: </strong>
                        {d.symptoms}
                      </p>
                      <p className="text-xs sm:text-sm text-[#46574D]">
                        <strong className="text-[#16231C]">Prevention: </strong>
                        {d.prevention}
                      </p>
                      <div className="p-3 rounded-lg bg-[#F2F6F3] border border-[#E2E9E4] space-y-1 text-xs sm:text-sm">
                        <div className="font-semibold text-[#166534]">
                          Recommended Medicine: {d.recommendedMedicine}
                        </div>
                        <div className="text-xs text-[#46574D]">{d.applicationNote}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#16231C]">
                  Common Pests &amp; Recommended Medicines
                </h3>
                <div className="divide-y divide-[#E2E9E4]">
                  {selected.commonPests.map((p) => (
                    <div key={p.name} className="py-4 first:pt-0 last:pb-0 space-y-2">
                      <div className="font-semibold text-sm text-[#16231C]">{p.name}</div>
                      <p className="text-xs sm:text-sm text-[#46574D]">
                        <strong className="text-[#16231C]">Symptoms: </strong>
                        {p.symptoms}
                      </p>
                      <p className="text-xs sm:text-sm text-[#46574D]">
                        <strong className="text-[#16231C]">Cultural / IPM Control: </strong>
                        {p.management}
                      </p>
                      <div className="p-3 rounded-lg bg-[#F2F6F3] border border-[#E2E9E4] space-y-1 text-xs sm:text-sm">
                        <div className="font-semibold text-[#166534]">
                          Recommended Medicine: {p.recommendedMedicine}
                        </div>
                        <div className="text-xs text-[#46574D]">{p.applicationNote}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-3">
                <h3 className="font-display text-base font-semibold text-[#16231C]">
                  Preventive Measures
                </h3>
                <ul className="space-y-2 text-sm text-[#46574D] list-disc pl-5">
                  {selected.preventiveMeasures.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-3">
                <h3 className="font-display text-base font-semibold text-[#16231C]">
                  Field Management Suggestions
                </h3>
                <ul className="space-y-2 text-sm text-[#46574D] list-disc pl-5">
                  {selected.managementSuggestions.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900 leading-relaxed">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Safe Pesticide &amp; Medicine Usage:</strong> Always read the product label
                for exact dilution per litre of water and pre-harvest waiting period. Wear gloves
                and a mask while mixing/spraying, spray during cool morning or evening hours (never
                in peak midday heat or during bee pollination), and verify with your local Krishi
                Vigyan Kendra (KVK) dealer before mixing chemicals.
              </span>
            </div>
          </div>
        )
      )}
    </div>
  );
}
