
async function testSimple() {
  const url = "https://trends.google.com/trends/api/widgetdata/multiline";
  const req = {
    time: "2024-01-01 2024-12-31",
    geo: "CN-BJ",
    keyword: "should i sell gold"
  };
  
  const params = new URLSearchParams({
    req: JSON.stringify(req)
  });

  console.log(`Testing simple Trends API: ${url}?${params.toString()}`);
  
  try {
    const response = await fetch(`${url}?${params.toString()}`);
    const text = await response.text();
    console.log("Status:", response.status);
    console.log("Response text (first 500 chars):", text.substring(0, 500));
  } catch (err) {
    console.error("Fetch failed:", err);
  }
}

testSimple();
