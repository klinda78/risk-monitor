
const googleTrends = require('google-trends-api');

async function test() {
  const keywords = ['panic selling oil'];
  const startDate = new Date('2024-01-01');
  const endDate = new Date('2024-12-31');

  console.log(`Testing Google Trends API with keywords: ${keywords}`);
  try {
    const results = await googleTrends.interestOverTime({
      keyword: keywords,
      startTime: startDate,
      endTime: endDate,
      geo: 'US'
    });
    console.log("Success! Response length:", results.length);
    const data = JSON.parse(results);
    console.log("Successfully parsed JSON.");
    if (data.default && data.default.timelineData && data.default.timelineData.length > 0) {
      console.log("Data points found:", data.default.timelineData.length);
      console.log("Last data point:", JSON.stringify(data.default.timelineData[data.default.timelineData.length - 1], null, 2));
    } else {
      console.log("No timeline data found in the response.");
    }
  } catch (err) {
    console.error("Error occurred:", err);
    if (err.requestBody) {
      console.error("Error Response Body snippet:", err.requestBody.substring(0, 200));
    }
  }
}

test();
