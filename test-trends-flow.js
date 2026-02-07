
async function fetchTrendsFlow() {
  const keyword = "电动车";
  const geo = "CN-BJ";
  const time = "2024-01-01 2024-12-31";
  const hl = "en-US";
  const tz = "0";

  console.log(`Starting full flow for: ${keyword} (${geo})`);

  // Step 1: Explore
  const exploreUrl = "https://trends.google.com/trends/api/explore";
  const exploreReq = {
    comparisonItem: [{ keyword, geo, time }],
    category: 0,
    property: ""
  };
  
  const exploreParams = new URLSearchParams({
    hl,
    tz,
    req: JSON.stringify(exploreReq)
  });

  try {
    console.log("Step 1: Fetching tokens from /api/explore...");
    const exploreRes = await fetch(`${exploreUrl}?${exploreParams.toString()}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "application/json, text/plain, */*",
        "Referer": "https://trends.google.com/trends/explore",
      }
    });

    let text = await exploreRes.text();
    // Google prefix
    text = text.replace(")]}'\n", "");
    const data = JSON.parse(text);
    
    // Find the TIMESERIES widget
    const widget = data.widgets.find(w => w.id === "TIMESERIES");
    if (!widget) {
      throw new Error("Could not find TIMESERIES widget in explore response");
    }

    const token = widget.token;
    console.log("Success! Token obtained:", token);

    // Step 2: Widget Data
    const multilineUrl = "https://trends.google.com/trends/api/widgetdata/multiline";
    const multilineReq = widget.request; // Usually contains the pre-formatted request
    
    const multilineParams = new URLSearchParams({
      hl,
      tz,
      req: JSON.stringify(multilineReq),
      token
    });

    console.log("Step 2: Fetching data from /api/widgetdata/multiline...");
    const multilineRes = await fetch(`${multilineUrl}?${multilineParams.toString()}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Referer": "https://trends.google.com/trends/explore",
      }
    });

    let mText = await multilineRes.text();
    mText = mText.replace(")]}'\n", "");
    const mData = JSON.parse(mText);

    console.log("Final Success! Data points count:", mData.default.timelineData.length);
    console.log("First data point:", JSON.stringify(mData.default.timelineData[0]));

  } catch (err) {
    console.error("Flow failed:", err);
  }
}

fetchTrendsFlow();
