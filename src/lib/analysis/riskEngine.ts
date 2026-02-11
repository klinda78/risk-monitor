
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

export function analyzeRisk(input: RiskEngineInput): { points: AnalysisPoint[], stats: any } {
  const { mainTrends, hookTrends, prices, config } = input;
  
  // FAIL-SAFE: If no trend data but we have prices, return points with null/zero attention
  if ((!mainTrends || mainTrends.length === 0) && prices.length > 0) {
      console.warn(`[RiskEngine] Missing Trends data for keyword: "${config.focusKeyword}". Trends count: ${mainTrends?.length || 0}. Prices count: ${prices.length}`);
      return {
          points: prices.map(p => ({
              date: p.date,
              price: p.close,
              attention: 0,
              riskState: 'NEUTRAL',
              percentile: 0,
              isHookTriggered: false
          })),
          stats: { mean: 0, max: 0, min: 0 }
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
  const allMainValues = baselineValues;
  const mean = allMainValues.length > 0 ? allMainValues.reduce((a, b) => a + b, 0) / allMainValues.length : 0;

  console.log(`[RiskEngine] Alining ${prices.length} price points with ${mainTrends.length} trend points for "${config.focusKeyword}"`);

  const alignedPoints: AnalysisPoint[] = [];

  // SORT series by date once to ensure binary/nearest search works if needed
  const sortedTrends = [...mainTrends].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const findTrendValue = (priceDate: string, series: TrendDataPoint[], keyword?: string) => {
    if (!series.length) return 0;

    const target = new Date(priceDate).getTime();
    
    // Nearest match (usually the latest point that is <= target)
    let bestMatch = series[0];
    let found = false;

    for (let i = series.length - 1; i >= 0; i--) {
        const trendDate = new Date(series[i].date).getTime();
        if (trendDate <= target) {
            bestMatch = series[i];
            found = true;
            break;
        }
    }

    if (keyword && bestMatch.values && bestMatch.values[keyword] !== undefined) {
      return bestMatch.values[keyword];
    }
    return bestMatch.value || 0;
  };
  
  // Helper for rolling history (30 days)
  const getRollingHistory = (currentDate: string, series: TrendDataPoint[], days: number = 30) => {
    const target = new Date(currentDate).getTime();
    const start = target - (days * 24 * 60 * 60 * 1000);
    
    return series
        .filter(p => {
            const t = new Date(p.date).getTime();
            return t >= start && t <= target;
        })
        .map(p => {
            if (config.focusKeyword && p.values && p.values[config.focusKeyword] !== undefined) {
                return p.values[config.focusKeyword];
            }
            return p.value;
        });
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
