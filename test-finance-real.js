
const YahooFinance = require('yahoo-finance2').default;
const yahooFinance = new YahooFinance();

async function testFinance() {
    const tickers = ['GC=F', 'CL=F', '^GSPC'];
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');

    for (const ticker of tickers) {
        try {
            console.log(`Testing ${ticker}...`);
            const queryOptions = { 
                period1: startDate.toISOString().split('T')[0], 
                period2: endDate.toISOString().split('T')[0], 
                interval: '1d' 
            };
            
            const result = await yahooFinance.historical(ticker, queryOptions);
            console.log(`[${ticker}] SUCCESS: Fetched ${result.length} points.`);
        } catch (e) {
            console.error(`[${ticker}] FAILED:`, e.message);
        }
    }
}

testFinance();
