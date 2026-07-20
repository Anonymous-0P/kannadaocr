const rawApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || "";

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (!rawApiBaseUrl) {
    return normalizedPath;
  }

  return `${rawApiBaseUrl.replace(/\/+$/, "")}${normalizedPath}`;
}

export async function readJsonResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") || "";
  const text = await response.text();

  if (!contentType.includes("application/json")) {
    const preview = text.trim().slice(0, 120);
    throw new Error(
      preview.startsWith("<")
        ? "The API returned an HTML page instead of JSON. In production, run the Node/Express server or set VITE_API_BASE_URL to a deployed backend URL before building."
        : `The API returned ${contentType || "an unknown content type"} instead of JSON.`
    );
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("The API returned malformed JSON.");
  }
}
