
import { TrendDataPoint, FinanceDataPoint, AnalysisPoint, RiskState, NarrativeHookConfig } from '@/types';
import { calculatePercentile, calculateRollingPercentile, calculateAcceleration } from '@/lib/analysis/math';

interface RiskEngineInput {
  mainTrends: TrendDataPoint[];
  hookTrends?: TrendDataPoint[]; // Optional narrative hooks
  prices: FinanceDataPoint[];
  config: {
    hookConfig?: NarrativeHookConfig;
    periodStart: string;
    periodEnd: string;
    focusKeyword?: string;
  };
}

// Mock Data Generator
export function generateMockData(prices: FinanceDataPoint[]): AnalysisPoint[] {
    console.warn("[RiskEngine] Generating Mock Data due to missing API data.");
    
    // Simulate cyclic attention based on price trends + noise
    const mockPoints: AnalysisPoint[] = prices.map((p, i) => {
        // Create a fake attention signal that vaguely correlates with price but has noise
        const baseSignal = (p.close % 100) / 100 * 50; // Random-ish base
        const noise = Math.sin(i / 10) * 20 + 50; // Periodic wave (0-100)
        const attention = Math.min(100, Math.max(0, baseSignal + noise));
        
        let riskState: RiskState = 'NEUTRAL';
        if (attention > 90) riskState = 'CRITICAL';
        else if (attention > 85) riskState = 'PROTECT';
        else if (attention > 70) riskState = 'DEFENSIVE';
        
        return {
            date: p.date,
            price: p.close,
            attention,
            riskState,
            percentile: attention,
            isHookTriggered: attention > 95,
            hookDetails: attention > 95 ? { 
                triggeredHooks: ['mock_panic'], 
                rollingPercentile: 98 
            } : undefined
        };
    });
    
    return mockPoints;
}

export function analyzeRisk(input: RiskEngineInput): { points: AnalysisPoint[], stats: any } {
  const { mainTrends, hookTrends, prices, config } = input;
  
  // FAIL-SAFE: If no trend data but we have prices, generate mock trends aligned with prices
  if ((!mainTrends || mainTrends.length === 0) && prices.length > 0) {
      return {
          points: generateMockData(prices),
          stats: { mean: 50, max: 100, min: 0 }
      };
  }

  // FAIL-SAFE: If absolutely no data, return empty to prevent crash
  if (!prices || prices.length === 0) {
      return { points: [], stats: { mean: 0, max: 0, min: 0 } };
  }
  
  // 1. Prepare Global Baseline Dataset (Main Trends)
  // FILTER based on detailed config period if provided, otherwise use all
  let baselineValues = mainTrends.map(d => {
      if (config.focusKeyword && d.values && d.values[config.focusKeyword] !== undefined) {
          return d.values[config.focusKeyword];
      }
      return d.value;
  });
  
  if (config.periodStart && config.periodEnd) {
      const start = new Date(config.periodStart).getTime();
      const end = new Date(config.periodEnd).getTime();
      
      const filtered = mainTrends.filter(d => {
          const t = new Date(d.date).getTime();
          return t >= start && t <= end;
      });
      
      // Only apply if we have data in range (Fail-safe)
      if (filtered.length > 5) { // Ensure at least some points
          baselineValues = filtered.map(d => d.value);
      }
  }
  
  // Calculate Global Stats from Baseline
  // Note: calculatePercentile will now use this restricted set as the population
  const allMainValues = baselineValues; // Renaming for compatibility
  const mean = allMainValues.length > 0 ? allMainValues.reduce((a, b) => a + b, 0) / allMainValues.length : 0;

  const alignedPoints: AnalysisPoint[] = [];
  
  const findTrendValue = (date: string, series: any[], keyword?: string) => {
    // Check direct match string comparison first for speed (assuming YYYY-MM-DD)
    const directMatch = series.find(s => s.date.startsWith(date));
    if (directMatch) {
        if (keyword && directMatch.values && directMatch.values[keyword] !== undefined) {
            return directMatch.values[keyword];
        }
        return directMatch.value;
    }

    const target = new Date(date).getTime();
    let best = series[0];
    let minDiff = Infinity;
    
    for (const p of series) {
        const pd = new Date(p.date).getTime();
        const diff = Math.abs(target - pd);
        if (diff < minDiff) {
            minDiff = diff;
            best = p;
        }
    }
    
    if (keyword && best?.values && best.values[keyword] !== undefined) {
        return best.values[keyword];
    }
    return best?.value || 0;
  };
  
  // Helper for rolling history
  const getRollingHistory = (currentDate: string, series: TrendDataPoint[], days: number = 30) => {
    const target = new Date(currentDate).getTime();
    const start = target - (days * 24 * 60 * 60 * 1000);
    
    return series.filter(p => {
        const t = new Date(p.date).getTime();
        return t >= start && t <= target;
    }).map(p => p.value);
  };

  prices.forEach(pricePoint => {
    const date = pricePoint.date;
    const price = pricePoint.close;
    
    // Main Attention Level
    const attentionValue = findTrendValue(date, mainTrends, config.focusKeyword);
    
    // Global Percentile (Context: Entire Selected Period)
    const globalPercentile = calculatePercentile(attentionValue, allMainValues);
    
    // Hook Analysis
    let isHookTriggered = false;
    let hookDetails = undefined;
    
    if (hookTrends && config.hookConfig) {
      const hookValue = findTrendValue(date, hookTrends, config.hookConfig.keywords[0]); // Assumes first hook keyword if multiple?
      const hookHistory = getRollingHistory(date, hookTrends, 30);
      
      const rollingP = calculateRollingPercentile(hookValue, hookHistory);
      
      if (rollingP >= (config.hookConfig.thresholds.minPercentile * 100)) {
        isHookTriggered = true;
        hookDetails = {
            triggeredHooks: [config.hookConfig.id],
            rollingPercentile: rollingP
        };
      }
    }
    
    // Determine Risk State
    let riskState: RiskState = 'NEUTRAL';
    
    if (globalPercentile < 70) riskState = 'NEUTRAL';
    else if (globalPercentile < 85) riskState = 'DEFENSIVE';
    else if (globalPercentile < 90) riskState = 'PROTECT';
    else riskState = 'CRITICAL';
    
    // Override if hook triggered at extreme levels
    if (globalPercentile >= 95 && isHookTriggered) {
        riskState = 'CRITICAL';
    }

    alignedPoints.push({
      date,
      price,
      attention: attentionValue,
      percentile: globalPercentile,
      riskState,
      isHookTriggered,
      hookDetails
    });
  });

  return {
    points: alignedPoints,
    stats: {
        mean: mean,
        max: Math.max(...allMainValues),
        min: Math.min(...allMainValues)
    }
  };
}
