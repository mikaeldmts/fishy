import { CONFIG } from "lib/config";

export async function getSystemMessage(): Promise<string | null> {
  let response: Response;

  try {
    response = await window.fetch(
      `${CONFIG.SYSTEM_MESSAGE_URL}?v=${CONFIG.RELEASE_VERSION}`,
      {
        method: "GET",
      },
    );
  } catch {
    // Optional banner: an offline or failed request means there is nothing to
    // show, and the widget that calls this has no error state of its own.
    return null;
  }

  // If no file exists, return null. Both deploys answer an unknown path with
  // the SPA's index.html and a 200 (Vercel's rewrite, Cloudflare's
  // single-page-application handling), so the status alone doesn't say the file
  // is missing; the banner would otherwise render the whole page as its text.
  if (response.status === 404) {
    return null;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/plain")) {
    return null;
  }

  // Transport .txt based response
  const text = (await response.text()).trim();

  // Last guard in case a deployment serves the page with a text content type:
  // the banner renders whatever it gets, so an HTML document must never
  // reach it.
  if (!text || text.startsWith("<")) {
    return null;
  }

  return text;
}
