
import googleTrends from 'google-trends-api';

export async function fetchGoogleTrends(keywords: string[], startDate: Date, endDate: Date): Promise<Array<{ date: string; value: number }>> {
  try {
    console.log(`[GoogleTrends] Fetching "${keywords}" from ${startDate} to ${endDate}`);
    
    // google-trends-api logic
    const results = await googleTrends.interestOverTime({
      keyword: keywords,
      startTime: startDate,
      endTime: endDate,
      granularTimeResolution: true,
    });

    if (!results) {
        throw new Error("Empty response from Google Trends API");
    }

    // Defensive JSON parsing
    let parsedResults;
    try {
        parsedResults = JSON.parse(results);
    } catch (e) {
        console.error("[GoogleTrends] Response is not JSON. Likely HTML error page from Google.");
        console.error("[GoogleTrends] First 200 chars:", results.substring(0, 200));
        throw new Error("Google Trends returned HTML (likely blocked/rate-limited).");
    }
    
    if (!parsedResults.default || !parsedResults.default.timelineData) {
        console.warn("[GoogleTrends] Unexpected response structure:", parsedResults);
        return [];
    }

    const timeline: any[] = parsedResults.default.timelineData;
    
    return timeline.map((item) => {
      const values = item.value.map((v: number) => v);
      const maxValue = Math.max(...values);
      
      return {
        date: item.formattedTime, 
        value: maxValue
      };
    });

  } catch (error) {
    console.error("[GoogleTrends] Fetch Error:", error);
    // Return empty array to allow partial success (e.g. if only Finance data is available)
    // Or throw if strict
    throw error; // Let API handler decide
  }
}
