
import { AlertTriangle, TrendingUp, Layers } from "lucide-react";
import { AnalysisPoint, NarrativeHookConfig } from "@/types";

interface NarrativeScannerProps {
  point: AnalysisPoint | null;
  mainKeywords: string[];
  hookConfigs: NarrativeHookConfig[];
  onKeywordSelect?: (keyword: string) => void;
  activeKeyword?: string;
}

export default function NarrativeScanner({ 
    point, 
    mainKeywords, 
    hookConfigs, 
    onKeywordSelect,
    activeKeyword 
}: NarrativeScannerProps) {
  // Always show the configuration context (Keywords & Hooks) even if no point is selected
  // This allows the user to see what the system is tracking (Structural vs Narrative)
  
  const { isHookTriggered, hookDetails, percentile, riskState } = point || {
      isHookTriggered: false,
      hookDetails: undefined,
      percentile: 0,
      riskState: 'NEUTRAL' // Default state for display if null
  };

  // Find triggered hook details (if point exists)
  const triggeredConfigs = hookDetails?.triggeredHooks
    ?.map(id => hookConfigs.find(c => c.id === id))
    .filter((c): c is NarrativeHookConfig => !!c) || [];

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Header Breakdown (Only show if point is selected, otherwise show status placeholder) */}
      <div className="mb-6 space-y-4">
        <div className="flex justify-between items-end border-b border-gray-800 pb-2">
            <div>
                <span className="text-xs text-gray-500 uppercase tracking-wider block mb-1">Risk State</span>
                <span className={`text-xl font-bold ${
                    !point ? 'text-gray-600' :
                    riskState === 'CRITICAL' ? 'text-red-500' :
                    riskState === 'PROTECT' ? 'text-orange-500' :
                    riskState === 'DEFENSIVE' ? 'text-yellow-500' :
                    'text-gray-400'
                }`}>
                    {point ? riskState : 'STANDING BY'}
                </span>
            </div>
            <div className="text-right">
                <span className="text-xs text-gray-500 uppercase tracking-wider block mb-1">Crowding</span>
                <span className={`text-xl font-mono ${point ? 'text-purple-400' : 'text-gray-700'}`}>
                    {point ? `P${percentile.toFixed(1)}` : '--'}
                </span>
            </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 space-y-6">
        {/* SECTION 1: Main Attention Source (Always Visible) */}
        <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase mb-3 flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-500" /> Structural Attention Index
            </h3>
            <div className="bg-gray-900/50 border border-gray-800 rounded p-3">
                <div className="text-[10px] text-gray-500 mb-2">
                    Monitoring long-term crowding via:
                </div>
                <div className="flex flex-wrap gap-2">
                    {mainKeywords && mainKeywords.length > 0 ? mainKeywords.map(kw => (
                        <button 
                            key={kw} 
                            onClick={() => onKeywordSelect?.(kw)}
                            className={`text-[10px] px-2 py-1 rounded border transition-colors ${
                                activeKeyword === kw 
                                ? 'bg-blue-600 text-white border-blue-500 shadow-[0_0_10px_rgba(37,99,235,0.3)]' 
                                : 'bg-blue-900/20 text-blue-400 border-blue-900/30 hover:bg-blue-800/30'
                            }`}
                        >
                            {kw}
                        </button>
                    )) : (
                        <span className="text-gray-600 text-[10px] italic">No main keywords requested</span>
                    )}
                </div>
            </div>
        </div>

        {/* SECTION 2: Negative Panic Hooks (Always Visible Config + Trigger Logic) */}
        <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" /> Negative Narrative Hooks
                {isHookTriggered && <span className="bg-red-500/20 text-red-500 text-[10px] px-1.5 py-0.5 rounded animate-pulse">TRIGGERED</span>}
            </h3>
            
            {/* If triggered, show the specific alert box */}
            {isHookTriggered && triggeredConfigs.length > 0 && (
                <div className="mb-4 space-y-2">
                    {triggeredConfigs.map(config => (
                        <div key={config.id} className="bg-red-900/10 border border-red-900/30 rounded p-3 animate-pulse">
                             <div className="flex items-start gap-3">
                                <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                                <div>
                                    <h4 className="text-sm font-bold text-red-400">ALERT: {config.id.toUpperCase().replace('_', ' ')}</h4>
                                    <div className="mt-1 text-[10px] text-red-500 font-mono">
                                        Rolling P{hookDetails?.rollingPercentile.toFixed(1)} &gt; 90%
                                    </div>
                                </div>
                             </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Always show what we are monitoring */}
            <div className="space-y-3">
                {hookConfigs.map(config => (
                    <div key={config.id} className={`border rounded p-3 transition-colors ${
                        // Highlight if this specific hook is the one triggered
                        isHookTriggered && hookDetails?.triggeredHooks?.includes(config.id)
                            ? 'bg-red-900/5 border-red-500/50' 
                            : 'bg-gray-900/30 border-gray-800 opacity-80 hover:opacity-100'
                    }`}>
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{config.id}</span>
                            <span className="text-[9px] text-gray-600 border border-gray-800 px-1 rounded">30d Rolling</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 opacity-80">
                            {config.keywords.map(kw => (
                                <button 
                                    key={kw} 
                                    onClick={() => onKeywordSelect?.(kw)}
                                    className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                                        activeKeyword === kw 
                                        ? 'bg-red-600 text-white border-red-500' 
                                        : 'bg-gray-950 text-gray-500 border-gray-800 hover:border-gray-600'
                                    }`}
                                >
                                    {kw}
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
}
