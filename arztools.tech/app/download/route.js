export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const targetUrl = new URL("https://api.arztools.tech/download");

  for (const [key, value] of searchParams.entries()) {
    targetUrl.searchParams.append(key, value);
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: targetUrl.toString()
    }
  });
}
