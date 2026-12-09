import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

/** Default handlers shared by all tests. Tests add their own with server.use(...). */
export const handlers = [
  http.get("*/api/auth/csrf", () => {
    document.cookie = "XSRF-TOKEN=fresh-token; path=/";
    return new HttpResponse(null, { status: 204 });
  }),
  // Signed out unless a test says otherwise.
  http.get("*/api/auth/me", () => HttpResponse.json({ code: "UNAUTHENTICATED" }, { status: 401 })),
];

export const server = setupServer(...handlers);
