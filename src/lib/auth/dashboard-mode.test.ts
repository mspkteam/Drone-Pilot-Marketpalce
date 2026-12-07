import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canUseRoleSwitcher,
  defaultDashboardMode,
  resolveDashboardMode,
} from "@/lib/auth/dashboard-mode";
import { canAccessDashboard } from "@/lib/auth/permissions";

describe("dashboard mode switcher", () => {
  it("allows officers with a pilot profile to switch", () => {
    assert.equal(
      canUseRoleSwitcher({ role: "admin", hasPilotProfile: true }),
      true,
    );
    assert.equal(
      canUseRoleSwitcher({ role: "moderator", hasPilotProfile: true }),
      true,
    );
    assert.equal(
      canUseRoleSwitcher({ role: "pilot", hasPilotProfile: true }),
      false,
    );
    assert.equal(
      canUseRoleSwitcher({ role: "admin", hasPilotProfile: false }),
      false,
    );
  });

  it("defaults officers to management mode", () => {
    assert.equal(
      defaultDashboardMode({ role: "admin", hasPilotProfile: true }),
      "management",
    );
    assert.equal(
      resolveDashboardMode({
        role: "admin",
        hasPilotProfile: true,
        cookieValue: "pilot",
      }),
      "pilot",
    );
  });

  it("gates dashboards by mode for switchable officers", () => {
    assert.equal(
      canAccessDashboard("admin", "pilot", {
        hasPilotProfile: true,
        dashboardModeCookie: "pilot",
      }),
      true,
    );
    assert.equal(
      canAccessDashboard("admin", "admin", {
        hasPilotProfile: true,
        dashboardModeCookie: "pilot",
      }),
      false,
    );
    assert.equal(
      canAccessDashboard("admin", "admin", {
        hasPilotProfile: true,
        dashboardModeCookie: "management",
      }),
      true,
    );
    assert.equal(canAccessDashboard("pilot", "pilot"), true);
    assert.equal(canAccessDashboard("client", "pilot"), false);
  });
});
