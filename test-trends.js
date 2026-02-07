
const googleTrends = require('google-trends-api');

async function test() {
  const keywords = ['电动车'];
  const startDate = new Date('2024-01-01');
  const endDate = new Date('2024-12-31');

  console.log(`Testing Google Trends API with keywords: ${keywords}`);
  try {
    const results = await googleTrends.interestOverTime({
      keyword: keywords,
      startTime: startDate,
      endTime: endDate,
      geo: 'CN-BJ'
    });
    console.log("Success! Response length:", results.length);
    console.log("First 500 chars of response:", results.substring(0, 500));
  } catch (err) {
    console.error("Error occurred:", err);
  }
}

test();
