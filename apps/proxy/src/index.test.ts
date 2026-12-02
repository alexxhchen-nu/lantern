import { describe, expect, it } from "vitest";
import { createProxyApp } from "./index.js";

describe("@lantern/proxy OpenSpec scenarios", () => {
  const app = createProxyApp();
  const env = {
    ALLOWED_ORIGINS: "http://localhost:5173,https://lantern.example.com",
    PROXY_ACCESS_TOKEN: "test-secret-token-value"
  };

  it("Scenario: Health check returns ok JSON without auth", async () => {
    const res = await app.request("/api/health", { method: "GET" }, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual({ ok: true, service: "lantern-proxy" });
  });

  it("Scenario: Missing or invalid token is rejected with 401", async () => {
    const resMissing = await app.request("/api/protected/ping", { method: "GET" }, env);
    expect(resMissing.status).toBe(401);

    const resWrong = await app.request(
      "/api/protected/ping",
      {
        method: "GET",
        headers: { Authorization: "Bearer wrong-token" }
      },
      env
    );
    expect(resWrong.status).toBe(401);
  });

  it("Scenario: Valid Bearer token passes constant-time auth middleware", async () => {
    const res = await app.request(
      "/api/protected/ping",
      {
        method: "GET",
        headers: { Authorization: "Bearer test-secret-token-value" }
      },
      env
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, authenticated: true });
  });

  it("Scenario: Preflight CORS request succeeds for allowed origin", async () => {
    const res = await app.request(
      "/api/protected/ping",
      {
        method: "OPTIONS",
        headers: {
          Origin: "http://localhost:5173",
          "Access-Control-Request-Method": "GET",
          "Access-Control-Request-Headers": "Authorization"
        }
      },
      env
    );
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
    expect(res.headers.get("access-control-allow-headers")).toContain("Authorization");
  });
});
