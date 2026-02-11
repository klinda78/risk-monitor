
export interface TrendDataPoint {
  date: string;
  value: number;
  values?: Record<string, number>;
}

export interface FinanceDataPoint {
  date: string;
  close: number;
}

export type RiskState = 'NEUTRAL' | 'DEFENSIVE' | 'PROTECT' | 'CRITICAL';

export interface AnalysisPoint {
  date: string;
  price: number;
  attention: number;
  riskState: RiskState;
  percentile: number; // Global Percentile (0-100)
  isHookTriggered: boolean;
  hookDetails?: {
    triggeredHooks: string[]; // List of hook IDs or keywords
    rollingPercentile: number; // The 30-day rolling percentile that triggered it
  };
}

export interface AnalysisResponse {
  points: AnalysisPoint[];
  metadata: {
    asset: string;
    period: string; // e.g., "2022-2024"
    globalStats: {
      mean: number;
      stdDev: number;
      p75: number;
      p90: number;
      p95: number;
    };
  };
}

export interface NarrativeHookConfig {
  id: string;
  keywords: string[];
  thresholds: {
    rollingWindowDays: number;
    minPercentile: number;
    minAcceleration?: number;
  };
}
