import YahooFinance from 'yahoo-finance2';

const yahooFinance = new YahooFinance();

export async function fetchFinanceData(symbol: string, startDate: Date, endDate: Date) {
  try {
    const period1 = startDate.toISOString().split('T')[0];
    const period2 = endDate.toISOString().split('T')[0];

    const queryOptions = { period1, period2, interval: '1d' } as const;
    const result = await yahooFinance.historical(symbol, queryOptions);
    
    return result.map((item) => ({
      date: item.date.toISOString().split('T')[0],
      close: item.close
    }));
  } catch (error) {
    console.error(`[YahooFinance] Failed to fetch ${symbol}:`, error);
    // CRITICAL: We must throw here so the API route knows to switch to Mock Data
    throw error;
  }
}
