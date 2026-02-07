
const { fetchGoogleTrends } = require('./src/lib/trends');
const { format } = require('date-fns');

// Mock fetch because we are in Node and want to test the logic directly if possible, 
// but wait, src/lib/trends.ts uses native fetch which is available in Node 18+.

async function runTest() {
    const keywords = ['电动车'];
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-12-31');

    console.log("Starting verification of integrated fetchGoogleTrends...");
    try {
        const data = await fetchGoogleTrends(keywords, startDate, endDate);
        console.log("Success! Data points count:", data.length);
        if (data.length > 0) {
            console.log("First point:", data[0]);
            console.log("Last point:", data[data.length - 1]);
        }
    } catch (err) {
        console.error("Verification failed:", err);
    }
}

// Since trends.ts uses ES modules and imports date-fns, we might need ts-node or to run it in the app context.
// Better to just test the API route if the server is running.
console.log("Please verify via the API route directly since the lib uses ES modules.");
