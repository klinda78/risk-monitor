
"use client";

import { useState, useEffect, useMemo } from "react";
import { TrendingUp, Info, History } from "lucide-react";
import { AnalysisResponse, AnalysisPoint, NarrativeHookConfig } from "@/types";
import AssetSelector from "@/components/AssetSelector";
import TrendsChart from "@/components/TrendsChart";
import NarrativeScanner from "@/components/NarrativeScanner";
import HistoricalContext from "@/components/HistoricalContext";

// Configuration Logic (Aligned with product.md)
const getAssetConfig = (asset: string) => {
  const assets: Record<string, any> = {
    'GOLD': {
      mainAttentionKeywords: ["gold price", "buy gold", "gold investment"],
      negativeNarrativeHooks: [
        {
          id: "gold_fomo",
          keywords: ["should I sell gold", "gold price crash", "gold price drop today", "gold investment risk", "panic selling gold"],
          thresholds: { rollingWindowDays: 30, minPercentile: 0.9 } // 0.9 = 90%
        }
      ]
    },
    'STOCKS': {
      mainAttentionKeywords: ["stock market", "S&P 500", "Dow Jones", "NASDAQ"],
      negativeNarrativeHooks: [
        {
          id: "stocks_fomo",
          keywords: ["should I sell stocks", "stock price drop today", "panic selling", "market correction", "sell everything"],
          thresholds: { rollingWindowDays: 30, minPercentile: 0.9 }
        }
      ]
    },
    'OIL': {
      mainAttentionKeywords: ["oil price", "crude oil price", "WTI oil price", "Brent oil price"],
      negativeNarrativeHooks: [
        {
          id: "oil_fomo",
          keywords: ["should I sell oil", "oil price crash", "oil price drop today", "oil investment risk", "panic selling oil"],
          thresholds: { rollingWindowDays: 30, minPercentile: 0.9 }
        }
      ]
    }
  };
  return assets[asset] || assets['GOLD'];
};

export default function RiskDashboard() {
  const [data, setData] = useState<AnalysisResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("GOLD");
  const [selectedPoint, setSelectedPoint] = useState<AnalysisPoint | null>(null);
  const [activeTab, setActiveTab] = useState<'MONITOR' | 'CONTEXT'>('MONITOR');
  const [baselineRange, setBaselineRange] = useState<{start: string, end: string} | null>(null);
  const [activeKeyword, setActiveKeyword] = useState<string>("");

  // Memoize config so it's stable and shared
  const currentConfig = useMemo(() => getAssetConfig(selectedAsset), [selectedAsset]);

  useEffect(() => {
    if (!selectedAsset) return;
    
    // If we just changed asset, reset keyword to first one
    const config = getAssetConfig(selectedAsset);
    if (!activeKeyword || !config.mainAttentionKeywords.includes(activeKeyword) && !config.negativeNarrativeHooks[0].keywords.includes(activeKeyword)) {
        setActiveKeyword(config.mainAttentionKeywords[0]);
        return; // Next effect run will handle the fetch
    }

    fetchData(selectedAsset, baselineRange, activeKeyword);
  }, [selectedAsset, activeKeyword]);

  const fetchData = async (asset: string, customBaseline: {start: string, end: string} | null, focusKeyword?: string) => {
    setLoading(true);
    try {
        const config = getAssetConfig(asset);
        const primaryHook = config.negativeNarrativeHooks[0];

        // Use focusKeyword if provided, otherwise fall back to all main keywords
        const keywordsToFetch = focusKeyword ? [focusKeyword] : config.mainAttentionKeywords;

        const endDate = new Date();
        const endStr = endDate.toISOString().split('T')[0];

        const res = await fetch('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                asset,
                range: { start: "2020-01-01", end: endStr },
                keywords: keywordsToFetch,
                hookConfig: {
                    id: primaryHook.id,
                    keywords: primaryHook.keywords,
                    thresholds: primaryHook.thresholds
                },
                baselineRange: customBaseline
            })
        });
        
        if (!res.ok) throw new Error("Failed to fetch");
        
        const json = await res.json();
        setData(json);
    } catch (err) {
        console.error(err);
    } finally {
        setLoading(false);
    }
  };

  const handleRangeSelect = (start: string, end: string) => {
      setBaselineRange({ start, end });
      fetchData(selectedAsset, { start, end }, activeKeyword);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 p-6 font-mono flex flex-col">
      {/* Header */}
      <header className="flex justify-between items-center mb-6 border-b border-gray-800 pb-4">
        <h1 className="text-2xl font-bold text-blue-500 flex items-center gap-2 tracking-tight">
          <TrendingUp className="w-6 h-6" />
          RISK<span className="text-gray-100">OS</span>_V1
        </h1>
        <div className="flex gap-4">
            <AssetSelector currentAsset={selectedAsset} onAssetChange={setSelectedAsset} />
            
            <div className="flex bg-gray-900 rounded p-1 border border-gray-800">
                <button 
                    onClick={() => setActiveTab('MONITOR')}
                    className={`px-4 py-1.5 text-sm rounded transition-colors ${activeTab === 'MONITOR' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                    Risk Monitor
                </button>
                <button 
                    onClick={() => setActiveTab('CONTEXT')}
                    className={`px-4 py-1.5 text-sm rounded transition-colors flex items-center gap-2 ${activeTab === 'CONTEXT' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                    <History className="w-3 h-3" /> Context
                </button>
            </div>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-0">
        
        {/* Left Panel: Chart (3 Cols) */}
        <div className="lg:col-span-3 bg-gray-900/40 border border-gray-800 rounded-lg p-1 flex flex-col relative overflow-hidden backdrop-blur-sm shadow-xl">
            {loading && (
                <div className="absolute inset-0 z-50 bg-gray-950/80 flex items-center justify-center">
                    <div className="text-blue-500 animate-pulse text-xl font-bold font-mono tracking-widest">INITIALIZING DATA STREAMS...</div>
                </div>
            )}
            
            <div className="flex-1 w-full min-h-[500px] p-4 relative">
                {activeTab === 'MONITOR' ? (
                    data ? (
                        <TrendsChart 
                            // Filter to show only the last 30 days of data in Monitor Mode
                            data={data.points.slice(-30)} 
                            onPointDoubleClick={setSelectedPoint} 
                        />
                    ) : (
                        <div className="flex items-center justify-center h-full text-gray-600 animate-pulse">Waiting for Signal...</div>
                    )
                ) : (
                    data ? (
                        <HistoricalContext 
                            data={data.points} 
                            currentRange={baselineRange || { start: "2020-01-01", end: "2024-12-31" }}
                            onRangeSelect={handleRangeSelect}
                            selectedKeyword={activeKeyword}
                        />
                    ) : (
                        <div className="flex items-center justify-center h-full text-gray-600">NO CONTEXT DATA</div>
                    )
                )}
            </div>
            
            {/* Footer Legend */}
            {activeTab === 'MONITOR' && (
                <div className="pb-2 flex justify-center gap-8 text-[10px] text-gray-500 uppercase tracking-widest border-t border-gray-800/50 pt-2 mx-4 select-none">
                    <div className="flex items-center gap-1.5"><div className="w-2 h-2 bg-gray-800 border border-gray-600"></div> Neutral (&lt;70)</div>
                    <div className="flex items-center gap-1.5"><div className="w-2 h-2 bg-yellow-900/50 border border-yellow-600"></div> Defensive (70-85)</div>
                    <div className="flex items-center gap-1.5"><div className="w-2 h-2 bg-orange-900/50 border border-orange-600"></div> Protect (85-90)</div>
                    <div className="flex items-center gap-1.5"><div className="w-2 h-2 bg-red-900/50 border border-red-600"></div> Critical (&gt;90)</div>
                </div>
            )}
        </div>

        {/* Right Panel: Narrative Scanner (1 Col) */}
        <div className="bg-gray-900/40 border border-gray-800 rounded-lg p-4 flex flex-col h-full overflow-hidden shadow-xl">
            <h2 className="text-xs font-bold text-gray-500 mb-4 flex items-center gap-2 uppercase tracking-widest border-b border-gray-800 pb-2">
                <Info className="w-3 h-3" /> Narrative Scanner
            </h2>
            
            <NarrativeScanner 
                point={selectedPoint} 
                mainKeywords={currentConfig.mainAttentionKeywords}
                hookConfigs={currentConfig.negativeNarrativeHooks}
                activeKeyword={activeKeyword}
                onKeywordSelect={setActiveKeyword}
            />
            
            {/* System Status Footer */}
            <div className="mt-auto pt-4 border-t border-gray-800">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <div className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </div>
                        <span className="text-[10px] text-green-500 font-bold tracking-wider">SYSTEM ONLINE</span>
                    </div>
                    <div className="text-[10px] text-gray-600 font-mono">v1.1.0</div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
