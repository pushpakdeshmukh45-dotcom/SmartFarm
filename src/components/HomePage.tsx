import { ArrowRight, Sprout, FlaskConical, Leaf, BookOpen, TrendingUp, History } from 'lucide-react';
import { PageId } from '../types';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
  modelAccuracy?: number;
}

const HERO_IMG = '/src/assets/images/hero_smart_farm_1797354376863.jpg';
const SOIL_IMG = '/src/assets/images/soil_health_testing_1797354376669.jpg';
const GRAINS_IMG = '/src/assets/images/crop_harvest_grains_1797354376195.jpg';

export default function HomePage({ onNavigate, modelAccuracy }: HomePageProps) {
  const modules: Array<{
    id: PageId;
    title: string;
    summary: string;
    detail: string;
    icon: typeof Sprout;
  }> = [
    {
      id: 'crop',
      title: 'Smart Crop Recommendation',
      summary: 'Random Forest ML + Agronomic Rule Engine',
      detail:
        'Combines N-P-K, pH, temperature, and rainfall ML predictions with soil type, season, water availability, and state suitability rules to rank the top 3 crops.',
      icon: Sprout,
    },
    {
      id: 'soil',
      title: 'Soil Health Analysis',
      summary: 'Macronutrient & Reaction Evaluation',
      detail:
        'Interprets Nitrogen, Phosphorus, Potassium, Soil pH, and soil texture against agricultural reference thresholds with practical soil amendment guidance.',
      icon: FlaskConical,
    },
    {
      id: 'fertilizer',
      title: 'Fertilizer Advisory',
      summary: 'Crop-Specific Nutrient Guidance',
      detail:
        'Compares field N-P-K levels against crop nutrient demand windows to identify deficiencies and suggest suitable organic and mineral fertilizer categories.',
      icon: Leaf,
    },
    {
      id: 'crop-care',
      title: 'Crop Care Guide',
      summary: 'Disease, Pest & Cultivation Reference',
      detail:
        'Structured agronomic handbook covering 12 major field crops—seasons, growing duration, common pests, disease symptoms, and preventive practices.',
      icon: BookOpen,
    },
    {
      id: 'market',
      title: 'Market Price Information',
      summary: 'Sample Historical Reference Trends',
      detail:
        'Explore minimum, maximum, and modal sample price trends across states and mandis with interactive Chart.js visualizations and clear historical labeling.',
      icon: TrendingUp,
    },
    {
      id: 'history',
      title: 'My Farming History',
      summary: 'Persistent SQLite Record Archive',
      detail:
        'Review past crop recommendations and soil analyses stored locally in SQLite, inspect full decision breakdowns, or remove outdated entries anytime.',
      icon: History,
    },
  ];

  const benefits = [
    {
      number: '01',
      title: 'Data-Grounded Crop Selection',
      text: 'Reduces guesswork before sowing by matching measured soil nutrients and seasonal rainfall with crop suitability instead of relying on habit alone.',
    },
    {
      number: '02',
      title: 'Balanced Soil & Fertilizer Planning',
      text: 'Highlights low or excess N-P-K levels and soil pH imbalances early so farmers avoid wasteful over-application of chemical inputs.',
    },
    {
      number: '03',
      title: 'Transparent Decision Explanations',
      text: 'Every recommendation clearly separates what the trained machine learning model predicted from how regional, water, and season rules adjusted the ranking.',
    },
    {
      number: '04',
      title: 'Offline-Ready Local Records',
      text: 'Stores field assessments locally in SQLite so growers and students can compare seasons and track soil changes across restarts.',
    },
  ];

  const steps = [
    {
      step: 'Step 01',
      title: 'Enter Soil & Field Conditions',
      text: 'Provide N, P, K, Soil pH, temperature, rainfall, soil type, water availability, season, farming type, and state.',
    },
    {
      step: 'Step 02',
      title: 'Random Forest Classification',
      text: 'The trained ensemble classifier evaluates numerical soil-climate features across 12 supported crops and outputs probability scores.',
    },
    {
      step: 'Step 03',
      title: 'Rule-Based Suitability Ranking',
      text: 'Agronomic rules filter and re-rank crops for season, soil compatibility, irrigation fit, and state suitability with explicit limitations.',
    },
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="bg-white border-b border-[#E2E9E4]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="flex items-center gap-2 text-xs font-medium text-[#46574D]">
              <span>SmartFarm</span>
              <span aria-hidden="true">·</span>
              <span>AI &amp; ML Agricultural Decision Support</span>
              {modelAccuracy !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#166534]">
                    {modelAccuracy}% Test Accuracy
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-bold tracking-tight text-[#16231C] text-balance">
              Smart Farming for a Better Future
            </h1>

            <p className="text-base leading-relaxed text-[#46574D] max-w-xl">
              SmartFarm is an AI and Machine Learning agricultural assistance system designed to help
              farmers and agronomy students make informed decisions on crop selection, soil health,
              fertilizer categories, pest prevention, and historical market reference prices.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('crop')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#166534] hover:bg-[#14532D] text-white text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#D4DFD7] bg-white hover:bg-[#F2F6F3] text-[#16231C] text-sm font-medium transition-colors duration-150"
              >
                <span>Model &amp; Project Guide</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[320px] rounded-xl overflow-hidden border border-[#E2E9E4] bg-[#F2F6F3]">
              <img
                src={HERO_IMG}
                alt="Sunlit green soybean and wheat fields in morning daylight"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5">
                <p className="text-xs text-white/90 font-medium">
                  12 Supported Field Crops · Random Forest Classifier + Transparent Rule Engine
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Six Core Feature Modules */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-[#166534]">Platform Modules</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#16231C]">
            Six Practical Tools for Field &amp; Crop Planning
          </h2>
          <p className="text-sm sm:text-base text-[#46574D]">
            Every module is connected to a real backend database or deterministic agronomy logic—no
            placeholder views or fabricated outputs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <article
                key={mod.id}
                className="bg-white border border-[#E2E9E4] rounded-xl p-6 flex flex-col justify-between gap-5 hover:border-[#A7C4B0] transition-colors duration-150"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="w-10 h-10 rounded-lg bg-[#F2F6F3] text-[#166534] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs text-[#46574D]">{mod.summary}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#16231C]">
                    {mod.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#46574D]">{mod.detail}</p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate(mod.id)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:text-[#14532D] transition-colors"
                  >
                    <span>Open Module</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Benefits of Smart Farming + Visual Rest */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6">
        <div className="bg-white border border-[#E2E9E4] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 min-h-[280px] bg-[#F2F6F3]">
            <img
              src={SOIL_IMG}
              alt="Farmer holding rich dark fertile loamy soil above a green field"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-8 sm:p-10 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#166534]">Why Smart Farming Matters</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#16231C]">
                Benefits of Data-Assisted Agriculture
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              {benefits.map((b) => (
                <div key={b.number} className="space-y-1.5">
                  <div className="font-mono text-xs font-medium text-[#166534] tabular-nums">
                    {b.number}.
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#16231C]">
                    {b.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#46574D]">{b.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How SmartFarm Works */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-[#F2F6F3] border border-[#E2E9E4] rounded-xl p-8 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#166534]">System Workflow</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#16231C]">
              How SmartFarm Generates Recommendations
            </h2>
            <p className="text-sm text-[#46574D]">
              A hybrid architecture separating statistical pattern learning from verifiable agronomic rules.
            </p>
          </div>

          <div className="space-y-5">
            {steps.map((s) => (
              <div
                key={s.step}
                className="bg-white border border-[#E2E9E4] rounded-lg p-5 space-y-1"
              >
                <div className="text-xs font-mono font-medium text-[#166534]">{s.step}</div>
                <h3 className="font-display text-base font-semibold text-[#16231C]">{s.title}</h3>
                <p className="text-sm text-[#46574D]">{s.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl overflow-hidden border border-[#E2E9E4] bg-white flex flex-col">
          <div className="h-64 sm:h-80 lg:flex-1 bg-[#F2F6F3]">
            <img
              src={GRAINS_IMG}
              alt="Sorted Indian agricultural grains including wheat, soybean, mustard, chickpea, and rice"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 space-y-3 border-t border-[#E2E9E4]">
            <h3 className="font-display text-lg font-semibold text-[#16231C]">
              Built for Transparency &amp; Learning
            </h3>
            <p className="text-sm text-[#46574D]">
              Supports Soybean, Wheat, Rice, Maize, Gram, Cotton, Mustard, Pigeon Pea, Groundnut,
              Millets, Lentil, and Sugarcane with real test-set evaluation metrics.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('crop-care')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#166534] hover:text-[#14532D]"
            >
              <span>Browse Crop Care Guide</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
