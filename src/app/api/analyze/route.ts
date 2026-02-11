
import { NextRequest, NextResponse } from 'next/server';
import { fetchGoogleTrends } from '@/lib/trends';
import { fetchFinanceData } from '@/lib/finance';
import { analyzeRisk } from '@/lib/analysis/riskEngine';
import { NarrativeHookConfig } from '@/types';

// Reverting to Node.js runtime because yahoo-finance2 depends on Node built-ins (node:fs)
// export const runtime = 'edge'; 

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { asset, keywords, range, hookConfig, fetchAll } = body;
    
    // Fallback Mock Price Generator
    const generateMockPrices = (ticker: string, start: Date, end: Date) => {
        const points = [];
        let current = new Date(start);
        let basePrice = ticker.includes('GC') ? 2000 : ticker.includes('CL') ? 70 : 5000;
        
        while (current <= end) {
            points.push({
                date: current.toISOString().split('T')[0],
                close: basePrice + Math.sin(points.length / 10) * (basePrice * 0.05)
            });
            current.setDate(current.getDate() + 1);
        }
        return points;
    };

    const startDate = new Date(range.start);
    const endDate = new Date(range.end);
    
    const tickerMap: Record<string, string> = {
        'GOLD': 'GC=F',
        'OIL': 'CL=F',
        'STOCKS': '^GSPC'
    };
    const ticker = tickerMap[asset] || asset;

    // If fetchAll is requested, we just return the raw data and let the client analyze
    if (fetchAll) {
        console.log(`[API] Fetching full Universe for ${asset} (${range.start} to ${range.end})`);
        
        // Parallel fetch for main and hook keywords
        const allKeywords = [...(keywords || []), ...((hookConfig as any)?.keywords || [])];
        const uniqueKeywords = Array.from(new Set(allKeywords));

        let trendsData: any[] = [];
        let financeData: any[] = [];
        let isMock = false;
        
        try {
            const [tData, fData] = await Promise.all([
                uniqueKeywords.length > 0 
                    ? fetchGoogleTrends(uniqueKeywords, startDate, endDate) 
                    : Promise.resolve([]),
                fetchFinanceData(ticker, startDate, endDate)
            ]);
            trendsData = tData;
            financeData = fData;
        } catch (innerError) {
            console.error("[API] Real Data Fetch Failed, falling back to mocks...");
            isMock = true;
            if (!financeData.length) {
                try { 
                    financeData = await fetchFinanceData(ticker, startDate, endDate); 
                } catch(fErr) { 
                    financeData = generateMockPrices(ticker, startDate, endDate);
                }
            }
        }

        return NextResponse.json({
            rawTrends: trendsData, 
            prices: financeData,
            isMock
        });
    }

    // Legacy/Standard path for selective updates
    const fetches: Promise<any>[] = [
        fetchGoogleTrends(keywords, startDate, endDate),
        fetchFinanceData(ticker, startDate, endDate)
    ];

    const hasHookKeywords = hookConfig && (hookConfig as any).keywords && (hookConfig as any).keywords.length > 0;
    if (hasHookKeywords) {
        fetches.push(fetchGoogleTrends((hookConfig as any).keywords, startDate, endDate));
    }

    const results = await Promise.allSettled(fetches);
    
    // ... (rest of processing)
    const trendsResults = results[0];
    const financeResults = results[1];
    const hookResults = hasHookKeywords ? results[2] : null;

    let mainTrends: any[] = trendsResults.status === 'fulfilled' ? trendsResults.value : [];
    let hookTrendsData: any[] = (hookResults && hookResults.status === 'fulfilled') ? hookResults.value : [];
    let financeData: any[] = financeResults.status === 'fulfilled' ? financeResults.value : [];

    if (!mainTrends.length && !financeData.length) {
        throw new Error("Failed to fetch both Trends and Finance data.");
    }

    const result = analyzeRisk({
        mainTrends,
        hookTrends: hookTrendsData,
        prices: financeData,
        config: {
            periodStart: body.baselineRange ? body.baselineRange.start : range.start,
            periodEnd: body.baselineRange ? body.baselineRange.end : range.end,
            hookConfig: hookConfig as NarrativeHookConfig
        }
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("[API] CRITICAL handler error:", error);
    return NextResponse.json({ error: "Internal Server Error", details: String(error) }, { status: 500 });
  }
}
