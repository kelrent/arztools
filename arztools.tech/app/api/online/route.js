import axios from "axios";

let cachedData = null;
let lastFetchTime = 0;
const CACHE_DURATION = 5 * 60 * 1000;

async function fetchOnlineFromAPI() {
  const response = await axios.get("https://api.arztools.tech/statistics", {
    headers: {
      "User-Agent": "Arztools-Website/1.0"
    },
    timeout: 10000
  });

  return response.data || [];
}

async function getOnline() {
  const now = Date.now();

  if (!cachedData || now - lastFetchTime > CACHE_DURATION) {
    cachedData = await fetchOnlineFromAPI();
    lastFetchTime = now;
  }

  return cachedData;
}

export async function GET() {
  try {
    const data = await getOnline();

    return Response.json({
      data,
      cached: Date.now() - lastFetchTime < 1000,
      lastUpdated: new Date(lastFetchTime).toISOString()
    });
  } catch (error) {
    console.error("Error in online API:", error);

    let errorMessage = "Failed to fetch online";
    let statusCode = 500;

    if (error.response) {
      errorMessage = error.response.data?.message || errorMessage;
      statusCode = error.response.status;
    } else if (error.code === "ECONNABORTED") {
      errorMessage = "Request timeout";
      statusCode = 408;
    }

    return Response.json(
      {
        error: errorMessage,
        details: error.message
      },
      { status: statusCode }
    );
  }
}
