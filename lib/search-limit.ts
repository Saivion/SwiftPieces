// fumadocs' advanced search means to cap results at 60 (searchAdvanced's `{ limit: 60, ...override }`),
// but its endpoint reads a missing `limit` param as `limit: undefined`, which overrides that default, so
// a one-letter query returns and highlights every match. Setting `search: { limit }` in the options does
// not help (the undefined is spread after it), so the cap goes on the request instead.
export const DEFAULT_SEARCH_LIMIT = 60;
export const MAX_SEARCH_LIMIT = 100;

export function limitSearchRequest(request: Request): Request {
  const url = new URL(request.url);
  const asked = Number(url.searchParams.get("limit"));
  const limit = url.searchParams.has("limit") && Number.isInteger(asked) && asked > 0 ? Math.min(asked, MAX_SEARCH_LIMIT) : DEFAULT_SEARCH_LIMIT;
  if (url.searchParams.get("limit") === String(limit)) return request;
  url.searchParams.set("limit", String(limit));
  return new Request(url, request);
}

export function withResultLimit(get: (request: Request) => Promise<Response>) {
  return (request: Request) => get(limitSearchRequest(request));
}
