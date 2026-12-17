interface D1Result<T> {
  results?: T[];
  success?: boolean;
}

interface D1Statement {
  first<T = unknown>(): Promise<T | null>;
}

interface D1Database {
  prepare(query: string): D1Statement;
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB?: D1Database;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      let database: "connected" | "not_configured" | "error" = "not_configured";

      if (env.DB) {
        try {
          await env.DB.prepare("SELECT 1 AS ok").first();
          database = "connected";
        } catch {
          database = "error";
        }
      }

      return json({
        service: "MyWarmWishes API",
        status: database === "error" ? "degraded" : "ok",
        database,
        timestamp: new Date().toISOString()
      }, database === "error" ? 503 : 200);
    }

    if (url.pathname.startsWith("/api/")) {
      return json({
        error: "This API endpoint has not been implemented yet.",
        code: "NOT_IMPLEMENTED"
      }, 501);
    }

    return env.ASSETS.fetch(request);
  }
} satisfies {
  fetch(request: Request, env: Env): Promise<Response>;
};
