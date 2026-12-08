import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canUseRoleSwitcher,
  dashboardHomeForMode,
  defaultDashboardMode,
  resolveDashboardMode,
} from "@/lib/auth/dashboard-mode";
import {
  canAccessDashboard,
  resolveDashboardHome,
  resolvePostLoginRedirect,
} from "@/lib/auth/permissions";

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
      canUseRoleSwitcher({ role: "super_admin", hasPilotProfile: true }),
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
    assert.equal(
      canUseRoleSwitcher({ role: "client", hasPilotProfile: false }),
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
    assert.equal(
      resolveDashboardMode({
        role: "admin",
        hasPilotProfile: true,
        cookieValue: "management",
      }),
      "management",
    );
    assert.equal(
      resolveDashboardMode({
        role: "admin",
        hasPilotProfile: true,
        cookieValue: "bogus",
      }),
      "management",
    );
  });

  it("ignores mode cookies for non-switchable users", () => {
    assert.equal(
      resolveDashboardMode({
        role: "pilot",
        hasPilotProfile: true,
        cookieValue: "management",
      }),
      "pilot",
    );
    assert.equal(
      resolveDashboardMode({
        role: "admin",
        hasPilotProfile: false,
        cookieValue: "pilot",
      }),
      "management",
    );
    assert.equal(
      resolveDashboardMode({
        role: "client",
        hasPilotProfile: false,
        cookieValue: "pilot",
      }),
      "management",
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
    assert.equal(
      canAccessDashboard("moderator", "pilot", {
        hasPilotProfile: true,
        dashboardModeCookie: "pilot",
      }),
      true,
    );
    assert.equal(
      canAccessDashboard("moderator", "admin", {
        hasPilotProfile: true,
        dashboardModeCookie: "pilot",
      }),
      false,
    );
    assert.equal(canAccessDashboard("pilot", "pilot"), true);
    assert.equal(canAccessDashboard("pilot", "admin"), false);
    assert.equal(canAccessDashboard("client", "pilot"), false);
    assert.equal(canAccessDashboard("admin", "client", { hasPilotProfile: true }), false);
  });

  it("blocks pure staff from pilot dashboard even with a pilot cookie", () => {
    assert.equal(
      canAccessDashboard("admin", "pilot", {
        hasPilotProfile: false,
        dashboardModeCookie: "pilot",
      }),
      false,
    );
    assert.equal(
      canAccessDashboard("moderator", "pilot", {
        hasPilotProfile: false,
        dashboardModeCookie: "pilot",
      }),
      false,
    );
  });

  it("resolves homes and post-login redirects by mode", () => {
    assert.equal(dashboardHomeForMode("pilot"), "/dashboard/pilot");
    assert.equal(dashboardHomeForMode("management"), "/dashboard/admin");

    assert.equal(
      resolveDashboardHome("admin", {
        hasPilotProfile: true,
        dashboardModeCookie: "pilot",
      }),
      "/dashboard/pilot",
    );
    assert.equal(
      resolveDashboardHome("admin", {
        hasPilotProfile: true,
        dashboardModeCookie: "management",
      }),
      "/dashboard/admin",
    );
    assert.equal(resolveDashboardHome("pilot"), "/dashboard/pilot");
    assert.equal(resolveDashboardHome("admin"), "/dashboard/admin");

    assert.equal(
      resolvePostLoginRedirect("admin", "/dashboard/pilot", {
        hasPilotProfile: true,
        dashboardModeCookie: "pilot",
      }),
      "/dashboard/pilot",
    );
    assert.equal(
      resolvePostLoginRedirect("admin", "/dashboard/pilot", {
        hasPilotProfile: true,
        dashboardModeCookie: "management",
      }),
      "/dashboard/admin",
    );
    assert.equal(
      resolvePostLoginRedirect("admin", "/dashboard/admin/users", {
        hasPilotProfile: true,
        dashboardModeCookie: "management",
      }),
      "/dashboard/admin/users",
    );
    assert.equal(
      resolvePostLoginRedirect("pilot", "/dashboard/admin", {}),
      "/dashboard/pilot",
    );
  });
});
