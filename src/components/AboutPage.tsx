import { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import JSZip from 'jszip';
import { Download, FileText } from 'lucide-react';
import { ModelMetrics } from '../types';

const SMARTFARM_RAW_FILES = import.meta.glob<string>(
  '/SmartFarm/**/*.{py,html,css,js,csv,md,txt}',
  { query: '?raw', import: 'default' }
);

interface AboutPageProps {
  metrics: ModelMetrics | null;
}

export default function AboutPage({ metrics }: AboutPageProps) {
  const impCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const impChartRef = useRef<Chart | null>(null);
  const [activeDoc, setActiveDoc] = useState<'none' | 'report' | 'viva' | 'readme'>('none');
  const [docContent, setDocContent] = useState<string>('');
  const [docLoading, setDocLoading] = useState(false);
  const [zipLoading, setZipLoading] = useState(false);

  useEffect(() => {
    if (!metrics || !impCanvasRef.current) return;
    if (impChartRef.current) {
      impChartRef.current.destroy();
      impChartRef.current = null;
    }

    const entries = Object.entries(metrics.featureImportances).sort((a, b) => b[1] - a[1]);
    impChartRef.current = new Chart(impCanvasRef.current, {
      type: 'bar',
      data: {
        labels: entries.map(([k]) => k),
        datasets: [
          {
            label: 'Feature Importance (%)',
            data: entries.map(([, v]) => v),
            backgroundColor: '#166534',
            borderRadius: 6,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            ticks: { callback: (v) => `${v}%` },
          },
        },
      },
    });

    return () => {
      if (impChartRef.current) {
        impChartRef.current.destroy();
        impChartRef.current = null;
      }
    };
  }, [metrics]);

  const loadDoc = async (doc: 'report' | 'viva' | 'readme') => {
    if (activeDoc === doc) {
      setActiveDoc('none');
      return;
    }
    setActiveDoc(doc);
    setDocLoading(true);
    try {
      const pathMap: Record<'report' | 'viva' | 'readme', string> = {
        report: '/SmartFarm/PROJECT_REPORT.md',
        viva: '/SmartFarm/viva_questions.md',
        readme: '/SmartFarm/README.md',
      };
      const loader = SMARTFARM_RAW_FILES[pathMap[doc]];
      if (!loader) {
        setDocContent('Document unavailable.');
      } else {
        const text = await loader();
        setDocContent(text);
      }
    } catch {
      setDocContent('Error loading documentation file.');
    } finally {
      setDocLoading(false);
    }
  };

  const handleDownloadZip = async () => {
    setZipLoading(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder('SmartFarm');
      if (folder) {
        await Promise.all(
          Object.entries(SMARTFARM_RAW_FILES).map(async ([filePath, loader]) => {
            const relPath = filePath.replace(/^\/SmartFarm\//, '');
            const content = await loader();
            folder.file(relPath, content);
          })
        );
      }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'SmartFarm_College_Mini_Project.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setZipLoading(false);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 space-y-12">
      {/* Intro */}
      <div className="max-w-3xl space-y-3">
        <p className="text-xs font-semibold text-[#166534]">About SmartFarm</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#16231C]">
          Architecture, Machine Learning &amp; Project Documentation
        </h1>
        <p className="text-sm sm:text-base text-[#46574D] leading-relaxed">
          SmartFarm is an academic AI &amp; Machine Learning agricultural assistance web system built
          to demonstrate how supervised classification and domain-grounded agronomy rules work
          together in a transparent, beginner-friendly application.
        </p>
      </div>

      {/* College Mini-Project Export & Docs */}
      <section className="bg-[#F2F6F3] border border-[#E2E9E4] rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="font-display text-xl font-bold text-[#16231C]">
              Complete Python / Flask College Mini-Project Pack
            </h2>
            <p className="text-sm text-[#46574D]">
              Download the complete Flask + Scikit-learn + Bootstrap 5 + SQLite + Chart.js source
              tree, <code className="font-mono text-xs">crop_recommendation.csv</code>,{' '}
              <code className="font-mono text-xs">train_model.py</code>, 20-section Project Report,
              and 32 Viva Questions &amp; Answers.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={zipLoading}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#166534] hover:bg-[#14532D] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{zipLoading ? 'Packaging ZIP...' : 'Download Project ZIP'}</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => loadDoc('report')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors ${
              activeDoc === 'report'
                ? 'bg-[#16231C] text-white border-[#16231C]'
                : 'bg-white text-[#16231C] border-[#D4DFD7] hover:bg-[#FAFBF9]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{activeDoc === 'report' ? 'Hide' : 'View'} 20-Section Project Report</span>
          </button>
          <button
            type="button"
            onClick={() => loadDoc('viva')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors ${
              activeDoc === 'viva'
                ? 'bg-[#16231C] text-white border-[#16231C]'
                : 'bg-white text-[#16231C] border-[#D4DFD7] hover:bg-[#FAFBF9]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{activeDoc === 'viva' ? 'Hide' : 'View'} Viva Questions (32 Q&amp;A)</span>
          </button>
          <button
            type="button"
            onClick={() => loadDoc('readme')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold transition-colors ${
              activeDoc === 'readme'
                ? 'bg-[#16231C] text-white border-[#16231C]'
                : 'bg-white text-[#16231C] border-[#D4DFD7] hover:bg-[#FAFBF9]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{activeDoc === 'readme' ? 'Hide' : 'View'} Windows 11 &amp; VS Code README</span>
          </button>
        </div>

        {activeDoc !== 'none' && (
          <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 max-h-[520px] overflow-y-auto">
            {docLoading ? (
              <p className="text-sm text-[#46574D]">Loading document...</p>
            ) : (
              <pre className="whitespace-pre-wrap font-sans text-sm text-[#16231C] leading-relaxed">
                {docContent}
              </pre>
            )}
          </div>
        )}
      </section>

      {/* Real Measured ML Evaluation */}
      {metrics && (
        <section className="space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[#16231C]">
              Live Random Forest Model Evaluation (Measured on Test Split)
            </h2>
            <p className="text-sm text-[#46574D]">
              All metrics below are computed directly on the held-out stratified 20% test split (
              {metrics.testRows} test samples out of {metrics.datasetRows} total rows across{' '}
              {metrics.classes.length} crops).
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E2E9E4] rounded-xl p-5">
              <div className="text-xs text-[#46574D]">Test Accuracy</div>
              <div className="font-mono text-2xl font-bold text-[#166534] tabular-nums mt-1">
                {metrics.accuracy}%
              </div>
            </div>
            <div className="bg-white border border-[#E2E9E4] rounded-xl p-5">
              <div className="text-xs text-[#46574D]">Macro F1 Score</div>
              <div className="font-mono text-2xl font-bold text-[#16231C] tabular-nums mt-1">
                {metrics.macroF1}%
              </div>
            </div>
            <div className="bg-white border border-[#E2E9E4] rounded-xl p-5">
              <div className="text-xs text-[#46574D]">Train / Test Split</div>
              <div className="font-mono text-2xl font-bold text-[#16231C] tabular-nums mt-1">
                {metrics.trainRows} / {metrics.testRows}
              </div>
            </div>
            <div className="bg-white border border-[#E2E9E4] rounded-xl p-5">
              <div className="text-xs text-[#46574D]">Decision Trees</div>
              <div className="font-mono text-2xl font-bold text-[#16231C] tabular-nums mt-1">
                {metrics.nEstimators}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-[#16231C]">
                Gini Feature Importances
              </h3>
              <div className="h-64 relative">
                <canvas ref={impCanvasRef} />
              </div>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#E2E9E4] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E2E9E4]">
                <h3 className="font-display text-base font-semibold text-[#16231C]">
                  Per-Class Test Set Metrics
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#FAFBF9] border-b border-[#E2E9E4] text-xs font-semibold text-[#46574D]">
                    <tr>
                      <th className="px-5 py-2.5">Crop Class</th>
                      <th className="px-5 py-2.5 text-right">Precision</th>
                      <th className="px-5 py-2.5 text-right">Recall</th>
                      <th className="px-5 py-2.5 text-right">F1 Score</th>
                      <th className="px-5 py-2.5 text-right">Test Support</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E9E4]">
                    {metrics.perClass.map((row) => (
                      <tr key={row.crop}>
                        <td className="px-5 py-2.5 font-medium text-[#16231C]">{row.crop}</td>
                        <td className="px-5 py-2.5 text-right font-mono tabular-nums">
                          {row.precision}%
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono tabular-nums">
                          {row.recall}%
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono font-semibold text-[#166534] tabular-nums">
                          {row.f1}%
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono tabular-nums text-[#46574D]">
                          {row.support}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* System Explanation Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#16231C]">
            How the Random Forest &amp; Rule Engine Separate Concerns
          </h2>
          <p className="text-sm text-[#46574D] leading-relaxed">
            The Random Forest model learns exclusively from the 7 numerical agronomic attributes (N,
            P, K, Temperature, Humidity, Soil pH, and Rainfall). Contextual farming realities such as
            Soil Type, Season (Kharif/Rabi/Zaid), Water Availability, Farming Type
            (Rainfed/Irrigated), and State are evaluated afterward by a deterministic Rule-Based
            Suitability Engine so users can inspect every score adjustment transparently.
          </p>
        </div>

        <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#16231C]">
            Project Limitations &amp; Future Scope
          </h2>
          <ul className="text-sm text-[#46574D] list-disc pl-5 space-y-1.5">
            <li>
              <strong>Crop Scope:</strong> Limited to 12 major field crops; horticulture and
              region-specific cultivars require expanded datasets.
            </li>
            <li>
              <strong>Soil Lab Testing:</strong> Web inputs cannot measure soil micronutrients (Zn,
              B, Fe, S) or electrical conductivity (EC).
            </li>
            <li>
              <strong>Environment Note:</strong> This live web preview evaluates predictions directly
              via the Gemini AI SDK (<code className="font-mono text-xs">@google/genai</code>) using
              embedded Random Forest benchmark metrics and browser local history, while the
              downloadable ZIP contains the complete Python + Flask + Scikit-learn + Joblib + SQLite
              codebase ready to train <code className="font-mono text-xs">crop_model.pkl</code>{' '}
              locally on Windows 11.
            </li>
            <li>
              <strong>Future Scope:</strong> Live IMD weather feeds, e-NAM/Agmarknet mandi API
              integration, and leaf-image disease detection via CNNs.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
