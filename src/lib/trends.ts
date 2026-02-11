import { format } from 'date-fns';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function fetchGoogleTrends(keywords: string[], startDate: Date, endDate: Date, geo: string = ""): Promise<Array<{ date: string; value: number }>> {
  try {
    // Add a small randomized jitter to avoid 429s in quick successions
    await sleep(Math.floor(Math.random() * 1000) + 500);

    const time = `${format(startDate, 'yyyy-MM-dd')} ${format(endDate, 'yyyy-MM-dd')}`;
    const hl = "en-US";
    const tz = "0";

    console.log(`[GoogleTrends] Fetching keywords: [${keywords.join(', ')}] (geo: ${geo || 'GLOBAL'}) from ${time}`);

    const headers: Record<string, string> = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
      "Accept-Language": "en-US,en;q=0.9",
      "Referer": "https://trends.google.com/trends/",
    };

    // Step 0: Get a session cookie by visiting the main page
    try {
        const initRes = await fetch("https://trends.google.com/trends/?geo=US", { headers });
        const cookies = initRes.headers.get("set-cookie");
        if (cookies) {
            headers["Cookie"] = cookies.split(';')[0];
            console.log("[GoogleTrends] Session cookie obtained.");
        }
    } catch (e) {
        console.warn("[GoogleTrends] Initial cookie fetch failed, proceeding without session.");
    }

    const apiHeaders: Record<string, string> = {
      ...headers,
      "Accept": "application/json, text/plain, */*",
      "Referer": "https://trends.google.com/trends/explore",
    };

    // Step 1: Explore to get tokens
    const exploreUrl = "https://trends.google.com/trends/api/explore";
    const exploreReq = {
      comparisonItem: keywords.map(kw => ({ keyword: kw, geo, time })),
      category: 0,
      property: ""
    };
    
    const exploreParams = new URLSearchParams({
      hl,
      tz,
      req: JSON.stringify(exploreReq)
    });

    const exploreRes = await fetch(`${exploreUrl}?${exploreParams.toString()}`, { headers: apiHeaders });
    if (!exploreRes.ok) {
        throw new Error(`Explore API failed with status: ${exploreRes.status}`);
    }

    let exploreText = await exploreRes.text();
    const exploreStart = exploreText.indexOf('{');
    if (exploreStart === -1) throw new Error("Could not find start of JSON in explore response");
    exploreText = exploreText.substring(exploreStart);
    const exploreData = JSON.parse(exploreText);
    
    const widget = exploreData.widgets.find((w: any) => w.id === "TIMESERIES");
    if (!widget) {
      throw new Error("Could not find TIMESERIES widget in explore response");
    }

    // Step 2: Fetch actual data using token
    const multilineUrl = "https://trends.google.com/trends/api/widgetdata/multiline";
    const multilineReq = widget.request;
    const token = widget.token;
    
    const multilineParams = new URLSearchParams({
      hl,
      tz,
      req: JSON.stringify(multilineReq),
      token
    });

    const multilineRes = await fetch(`${multilineUrl}?${multilineParams.toString()}`, { headers: apiHeaders });
    if (!multilineRes.ok) {
        throw new Error(`Multiline API failed with status: ${multilineRes.status}`);
    }

    let multilineText = await multilineRes.text();
    const multilineStart = multilineText.indexOf('{');
    if (multilineStart === -1) throw new Error("Could not find start of JSON in multiline response");
    multilineText = multilineText.substring(multilineStart);
    const multilineData = JSON.parse(multilineText);

    if (!multilineData.default || !multilineData.default.timelineData) {
        console.warn("[GoogleTrends] Unexpected response structure:", multilineData);
        return [];
    }

    const timeline: any[] = multilineData.default.timelineData;
    
    return timeline.map((item) => {
      const pointValues: Record<string, number> = {};
      item.value.forEach((v: number, i: number) => {
        pointValues[keywords[i]] = v;
      });
      
      return {
        date: item.formattedTime, 
        value: 0, // Fallback/default placeholder
        values: pointValues
      };
    });

  } catch (error) {
    console.error("[GoogleTrends] Fetch Error:", error);
    throw error;
  }
}
