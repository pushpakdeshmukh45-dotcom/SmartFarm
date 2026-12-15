import { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { Info, AlertCircle } from 'lucide-react';
import { MarketPriceRecord } from '../types';

interface MarketFilters {
  commodities: string[];
  states: string[];
  markets: Array<{ market: string; state: string; commodity: string }>;
}

export default function MarketPage() {
  const [filters, setFilters] = useState<MarketFilters>({
    commodities: [],
    states: [],
    markets: [],
  });
  const [commodity, setCommodity] = useState('Soybean');
  const [state, setState] = useState('All');
  const [market, setMarket] = useState('All');
  const [records, setRecords] = useState<MarketPriceRecord[]>([]);
  const [allRecords, setAllRecords] = useState<MarketPriceRecord[]>([]);
  const [notice, setNotice] = useState(
    'Sample Historical Reference Data — Not Live Mandi Prices'
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const trendCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compareCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trendChartRef = useRef<Chart | null>(null);
  const compareChartRef = useRef<Chart | null>(null);

  // Load full dataset once for cross-market comparison
  useEffect(() => {
    fetch('/api/market?commodity=All&state=All&market=All')
      .then((res) => res.json())
      .then((data) => {
        if (data.ok) {
          setAllRecords(data.records || []);
          if (data.filters) setFilters(data.filters);
          if (data.notice) setNotice(data.notice);
        }
      })
      .catch(() => {});
  }, []);

  // Load filtered records whenever filters change
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ commodity, state, market });
    fetch(`/api/market?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (!data.ok) {
          setError(data.error || 'Failed to load sample market data.');
          return;
        }
        setRecords(data.records || []);
        if (data.filters) setFilters(data.filters);
        if (data.notice) setNotice(data.notice);
      })
      .catch(() => {
        if (active) setError('Network error while loading market data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [commodity, state, market]);

  // Available states & markets matching current commodity
  const availableStates = useMemo(() => {
    if (commodity === 'All') return filters.states;
    const set = new Set(
      filters.markets.filter((m) => m.commodity === commodity).map((m) => m.state)
    );
    return Array.from(set).sort();
  }, [filters, commodity]);

  const availableMarkets = useMemo(() => {
    const list = filters.markets.filter((m) => {
      if (commodity !== 'All' && m.commodity !== commodity) return false;
      if (state !== 'All' && m.state !== state) return false;
      return true;
    });
    return Array.from(new Set(list.map((m) => m.market))).sort();
  }, [filters, commodity, state]);

  // Summary Stats
  const stats = useMemo(() => {
    if (records.length === 0) return null;
    const minVal = Math.min(...records.map((r) => r.min_price));
    const maxVal = Math.max(...records.map((r) => r.max_price));
    const avgModal = Math.round(
      records.reduce((acc, r) => acc + r.modal_price, 0) / records.length
    );
    return { minVal, maxVal, avgModal };
  }, [records]);

  // Trend Chart (Min, Modal, Max by Month)
  useEffect(() => {
    if (!trendCanvasRef.current) return;
    if (trendChartRef.current) {
      trendChartRef.current.destroy();
      trendChartRef.current = null;
    }
    if (records.length === 0) return;

    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const byMonth = months.map((m) => {
      const matches = records.filter((r) => r.month === m);
      if (matches.length === 0) return null;
      return {
        min: Math.round(matches.reduce((s, x) => s + x.min_price, 0) / matches.length),
        modal: Math.round(matches.reduce((s, x) => s + x.modal_price, 0) / matches.length),
        max: Math.round(matches.reduce((s, x) => s + x.max_price, 0) / matches.length),
      };
    });

    const activeMonths = months.filter((_, idx) => byMonth[idx] !== null);
    const activeData = byMonth.filter((x): x is NonNullable<typeof x> => x !== null);

    trendChartRef.current = new Chart(trendCanvasRef.current, {
      type: 'line',
      data: {
        labels: activeMonths,
        datasets: [
          {
            label: 'Max Price (₹/q)',
            data: activeData.map((d) => d.max),
            borderColor: '#15803D',
            backgroundColor: 'rgba(21, 128, 61, 0.08)',
            tension: 0.25,
            borderWidth: 2,
          },
          {
            label: 'Modal Price (₹/q)',
            data: activeData.map((d) => d.modal),
            borderColor: '#16231C',
            backgroundColor: 'rgba(22, 35, 28, 0.08)',
            tension: 0.25,
            borderWidth: 2.5,
          },
          {
            label: 'Min Price (₹/q)',
            data: activeData.map((d) => d.min),
            borderColor: '#B45309',
            backgroundColor: 'rgba(180, 83, 9, 0.08)',
            tension: 0.25,
            borderWidth: 2,
            borderDash: [4, 4],
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom' },
        },
        scales: {
          y: {
            ticks: {
              callback: (val) => `₹${val}`,
            },
          },
        },
      },
    });

    return () => {
      if (trendChartRef.current) {
        trendChartRef.current.destroy();
        trendChartRef.current = null;
      }
    };
  }, [records]);

  // Comparison Bar Chart (Average Modal Price across Markets for selected commodity or all commodities)
  useEffect(() => {
    if (!compareCanvasRef.current) return;
    if (compareChartRef.current) {
      compareChartRef.current.destroy();
      compareChartRef.current = null;
    }

    const source =
      commodity === 'All'
        ? allRecords
        : allRecords.filter((r) => r.commodity === commodity);

    if (source.length === 0) return;

    const grouped = new Map<string, number[]>();
    for (const r of source) {
      const key = commodity === 'All' ? r.commodity : `${r.market} (${r.state})`;
      const arr = grouped.get(key) || [];
      arr.push(r.modal_price);
      grouped.set(key, arr);
    }

    const labels = Array.from(grouped.keys());
    const values = labels.map((l) => {
      const arr = grouped.get(l)!;
      return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
    });

    compareChartRef.current = new Chart(compareCanvasRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Sample Avg Modal Price (₹/Quintal)',
            data: values,
            backgroundColor: '#166534',
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
        },
        scales: {
          y: {
            ticks: {
              callback: (val) => `₹${val}`,
            },
          },
        },
      },
    });

    return () => {
      if (compareChartRef.current) {
        compareChartRef.current.destroy();
        compareChartRef.current = null;
      }
    };
  }, [allRecords, commodity]);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="max-w-3xl space-y-2">
        <p className="text-xs font-semibold text-[#166534]">Module 5 · Price Reference Charts</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#16231C]">
          Agricultural Market Information
        </h1>
        <p className="text-sm sm:text-base text-[#46574D]">
          Inspect sample historical minimum, maximum, and modal mandi prices across commodities,
          states, and regional markets with interactive Chart.js trends.
        </p>
      </div>

      {/* Explicit Historical Sample Data Notice */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
        <Info className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong>{notice}:</strong> Live mandi APIs require external government or paid keys, so
          SmartFarm displays a curated offline SQLite sample dataset (Jul–Dec reference series, ₹ per
          quintal) strictly for academic demonstration and trend comparison.
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E9E4] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#16231C]">Commodity</span>
          <select
            value={commodity}
            onChange={(e) => {
              setCommodity(e.target.value);
              setState('All');
              setMarket('All');
            }}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
          >
            <option value="All">All Commodities</option>
            {filters.commodities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#16231C]">State</span>
          <select
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              setMarket('All');
            }}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
          >
            <option value="All">All States</option>
            {availableStates.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#16231C]">Market / Mandi</span>
          <select
            value={market}
            onChange={(e) => setMarket(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DFD7] bg-[#FAFBF9] focus:bg-white focus:outline-none focus:border-[#166534]"
          >
            <option value="All">All Markets</option>
            {availableMarkets.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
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

      {/* KPI Summary Strip */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white border border-[#E2E9E4] rounded-xl p-5 space-y-1">
            <div className="text-xs text-[#46574D]">Lowest Sample Min Price</div>
            <div className="font-mono text-2xl font-bold text-[#16231C] tabular-nums">
              ₹{stats.minVal.toLocaleString('en-IN')} / qtl
            </div>
          </div>
          <div className="bg-white border border-[#E2E9E4] rounded-xl p-5 space-y-1">
            <div className="text-xs text-[#46574D]">Average Sample Modal Price</div>
            <div className="font-mono text-2xl font-bold text-[#166534] tabular-nums">
              ₹{stats.avgModal.toLocaleString('en-IN')} / qtl
            </div>
          </div>
          <div className="bg-white border border-[#E2E9E4] rounded-xl p-5 space-y-1">
            <div className="text-xs text-[#46574D]">Peak Sample Max Price</div>
            <div className="font-mono text-2xl font-bold text-[#16231C] tabular-nums">
              ₹{stats.maxVal.toLocaleString('en-IN')} / qtl
            </div>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#16231C]">
              Sample Price Trend (Jul–Dec)
            </h2>
            <span className="text-xs text-[#46574D]">Historical Sample</span>
          </div>
          <div className="h-72 relative">
            {loading ? (
              <div className="h-full flex items-center justify-center text-sm text-[#46574D]">
                Loading chart...
              </div>
            ) : records.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#46574D]">
                No sample data available for the selected filter combination.
              </div>
            ) : (
              <canvas ref={trendCanvasRef} />
            )}
          </div>
        </div>

        <div className="bg-white border border-[#E2E9E4] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#16231C]">
              {commodity === 'All'
                ? 'Commodity Modal Price Comparison'
                : `${commodity} Modal Price Across Sample Markets`}
            </h2>
            <span className="text-xs text-[#46574D]">Historical Sample</span>
          </div>
          <div className="h-72 relative">
            <canvas ref={compareCanvasRef} />
          </div>
        </div>
      </div>

      {/* Tabular Records */}
      <div className="bg-white border border-[#E2E9E4] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E9E4] flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#16231C]">
            Sample Price Records ({records.length})
          </h2>
          <span className="text-xs text-[#46574D]">Unit: INR per Quintal (100 kg)</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAFBF9] border-b border-[#E2E9E4] text-xs font-semibold text-[#46574D]">
              <tr>
                <th className="px-6 py-3">Commodity</th>
                <th className="px-6 py-3">State</th>
                <th className="px-6 py-3">Market</th>
                <th className="px-6 py-3">Month (Sample)</th>
                <th className="px-6 py-3 text-right">Min Price</th>
                <th className="px-6 py-3 text-right">Modal Price</th>
                <th className="px-6 py-3 text-right">Max Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E9E4]">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-[#46574D]">
                    No historical sample records match the selected filters.
                  </td>
                </tr>
              ) : (
                records.map((row) => (
                  <tr key={row.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-6 py-3 font-medium text-[#16231C]">{row.commodity}</td>
                    <td className="px-6 py-3 text-[#46574D]">{row.state}</td>
                    <td className="px-6 py-3 text-[#46574D]">{row.market}</td>
                    <td className="px-6 py-3 text-[#46574D]">{row.month}</td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#46574D]">
                      ₹{row.min_price.toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums font-semibold text-[#166534]">
                      ₹{row.modal_price.toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-3 text-right font-mono tabular-nums text-[#46574D]">
                      ₹{row.max_price.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
