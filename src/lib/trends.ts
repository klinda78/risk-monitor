// @ts-ignore
import googleTrends from 'google-trends-api';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function fetchGoogleTrends(keywords: string[], startDate: Date, endDate: Date, geo: string = "US"): Promise<Array<{ date: string; value: number; values: Record<string, number> }>> {
  try {
    // Add a small randomized jitter to avoid 429s in quick successions
    await sleep(Math.floor(Math.random() * 1000) + 500);

    console.log(`[GoogleTrends] Fetching: [${keywords.join(', ')}] (${geo || 'US'}) ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);

    // Robust check for the interestOverTime function
    const interestOverTime = typeof (googleTrends as any).interestOverTime === 'function'
      ? (googleTrends as any).interestOverTime
      : (googleTrends as any).default?.interestOverTime;

    if (!interestOverTime) {
      console.error("[GoogleTrends] interestOverTime not found. googleTrends keys:", Object.keys(googleTrends || {}));
      throw new Error("google-trends-api initialization failed.");
    }

    const results = await interestOverTime({
      keyword: keywords,
      startTime: startDate,
      endTime: endDate,
      geo: geo || 'US'
    });

    if (!results) {
        throw new Error("Google Trends returned no response.");
    }

    const data = JSON.parse(results);

    if (!data.default || !data.default.timelineData || data.default.timelineData.length === 0) {
        console.warn("[GoogleTrends] No timeline data for:", keywords, "Response:", results.substring(0, 100));
        return [];
    }

    const timeline: any[] = data.default.timelineData;
    console.log(`[GoogleTrends] SUCCESS: Received ${timeline.length} points.`);
    
    return timeline.map((item) => {
      const pointValues: Record<string, number> = {};
      item.value.forEach((v: number, i: number) => {
        pointValues[keywords[i]] = v;
      });
      
      const date = new Date(parseInt(item.time) * 1000).toISOString().split('T')[0];
      
      return {
        date, 
        value: item.value[0] || 0,
        values: pointValues
      };
    });

  } catch (error) {
    console.error("[GoogleTrends] Fetch Error:", error);
    throw error;
  }
}
