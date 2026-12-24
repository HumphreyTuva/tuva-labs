export async function readApiResponse(response, label = 'The payment service') {
  const body = await response.text();
  try {
    return JSON.parse(body);
  } catch {
    throw new Error(`${label} returned an unreadable response (HTTP ${response.status}). Please try again or contact TUVA LABS.`);
  }
}
