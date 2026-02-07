
const { format } = require('date-fns');

// Generalized fetch-based Google Trends logic
async function fetchGoogleTrends(keywords, startDate, endDate, geo = "") {
  try {
    const time = `${format(startDate, 'yyyy-MM-dd')} ${format(endDate, 'yyyy-MM-dd')}`;
    const hl = "en-US";
    const tz = "0";

    console.log(`[Test] Fetching keywords: [${keywords.join(', ')}] (geo: ${geo || 'GLOBAL'}) from ${time}`);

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

    const headers = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36",
      "Accept": "application/json, text/plain, */*",
      "Referer": "https://trends.google.com/trends/explore",
    };

    const exploreRes = await fetch(`${exploreUrl}?${exploreParams.toString()}`, { headers });
    if (!exploreRes.ok) {
        throw new Error(`Explore API failed with status: ${exploreRes.status}`);
    }

    let exploreText = await exploreRes.text();
    exploreText = exploreText.replace(")]}'\n", "");
    const exploreData = JSON.parse(exploreText);
    
    const widget = exploreData.widgets.find((w) => w.id === "TIMESERIES");
    if (!widget) {
      throw new Error("Could not find TIMESERIES widget in explore response");
    }

    const multilineUrl = "https://trends.google.com/trends/api/widgetdata/multiline";
    const multilineReq = widget.request;
    const token = widget.token;
    
    const multilineParams = new URLSearchParams({
      hl,
      tz,
      req: JSON.stringify(multilineReq),
      token
    });

    const multilineRes = await fetch(`${multilineUrl}?${multilineParams.toString()}`, { headers });
    if (!multilineRes.ok) {
        throw new Error(`Multiline API failed with status: ${multilineRes.status}`);
    }

    let multilineText = await multilineRes.text();
    multilineText = multilineText.replace(")]}'\n", "");
    const multilineData = JSON.parse(multilineText);

    if (!multilineData.default || !multilineData.default.timelineData) {
        return [];
    }

    const timeline = multilineData.default.timelineData;
    return timeline.map((item) => {
      const values = item.value;
      const maxValue = Math.max(...values);
      return {
        date: item.formattedTime, 
        value: maxValue
      };
    });
  } catch (err) {
    console.error("Test error:", err);
    throw err;
  }
}

async function start() {
    const keywords = ['gold price', 'gold investment'];
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-12-31');
    
    try {
        const data = await fetchGoogleTrends(keywords, startDate, endDate);
        console.log("SUCCESS! Data points count:", data.length);
        if (data.length > 0) {
            console.log("First point:", data[0]);
        }
    } catch (e) {
        console.error("FAILED!");
    }
}

start();
