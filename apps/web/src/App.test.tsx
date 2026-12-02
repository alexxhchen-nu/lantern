import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { App } from "./App";
import { createWebPorts } from "./bootstrap";

describe("@lantern/web OpenSpec scenarios", () => {
  it("Scenario: Default web shell renders all four stable data-lantern-region hooks", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const { container } = render(<App ports={ports} search="" />);

    expect(container.querySelector('[data-lantern-region="toolbar"]')).not.toBeNull();
    expect(container.querySelector('[data-lantern-region="sidebar"]')).not.toBeNull();
    expect(container.querySelector('[data-lantern-region="timeline"]')).not.toBeNull();
    expect(container.querySelector('[data-lantern-region="reader"]')).not.toBeNull();
  });

  it("Scenario: Safe mode (?safe_mode=1) bypasses user CSS snippets and shows banner", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const snippets = [
      { id: "snip-1", name: "Test CSS", css: "body { opacity: 0; }", enabled: true }
    ];

    const normal = render(<App ports={ports} initialSnippets={snippets} search="" />);
    expect(normal.container.querySelector('style[data-lantern-snippet="snip-1"]')).not.toBeNull();
    normal.unmount();

    const safe = render(
      <App ports={ports} initialSnippets={snippets} search="?safe_mode=1" />
    );
    expect(safe.container.querySelector('style[data-lantern-snippet="snip-1"]')).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("安全模式");
  });
});
