import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mapPersonnelClientRoleLabel,
  mapPersonnelPilotRoleLabel,
  PERSONNEL_DISPLAY_ROLE_LABELS,
} from "@/lib/admin/personnel-role-labels";

describe("personnel display role labels", () => {
  it("keeps Role as Pilot and Grade separate (never grade-as-role)", () => {
    const a4 = mapPersonnelPilotRoleLabel({
      tierCode: "A4_SENIOR_FLIGHT_OFFICER",
      planName: "A-4 Senior Flight Officer",
      instructorAddonActive: false,
    });
    assert.equal(a4.label, PERSONNEL_DISPLAY_ROLE_LABELS.pilot);
    assert.equal(a4.filter, PERSONNEL_DISPLAY_ROLE_LABELS.pilot);
    assert.equal(a4.gradeLabel, "A-4 Senior Flight Officer");

    const instructor = mapPersonnelPilotRoleLabel({
      tierCode: "A4_SENIOR_FLIGHT_OFFICER",
      planName: "A-4 Senior Flight Officer",
      instructorAddonActive: true,
    });
    assert.equal(instructor.label, PERSONNEL_DISPLAY_ROLE_LABELS.instructor);
    assert.equal(instructor.filter, PERSONNEL_DISPLAY_ROLE_LABELS.instructor);
    assert.equal(instructor.gradeLabel, "A-4 Senior Flight Officer");
    assert.doesNotMatch(instructor.label, /Squadron Lead/i);
  });

  it("prefers org officer Role over instructor and grade", () => {
    const appointed = mapPersonnelPilotRoleLabel({
      tierCode: "A6_CAPTAIN",
      planName: "A-6 Captain",
      instructorAddonActive: true,
      orgRole: "squadron_commander",
      orgRoleUnitLabel: "California Squadron",
    });
    assert.equal(appointed.label, "Squadron Commander · California Squadron");
    assert.equal(appointed.filter, "Squadron Commander");
    assert.equal(appointed.gradeLabel, null);
  });

  it("maps elite filter bucket without putting grade in Role", () => {
    const elite = mapPersonnelPilotRoleLabel({
      tierCode: "A6_CAPTAIN",
      planName: "A-6 Captain",
      instructorAddonActive: false,
    });
    assert.equal(elite.label, PERSONNEL_DISPLAY_ROLE_LABELS.pilot);
    assert.equal(elite.filter, PERSONNEL_DISPLAY_ROLE_LABELS.elitePilot);
    assert.equal(elite.gradeLabel, "A-6 Captain");

    const eliteFallback = mapPersonnelPilotRoleLabel({
      tierCode: "A6_CAPTAIN",
      planName: null,
      instructorAddonActive: false,
    });
    assert.equal(eliteFallback.label, PERSONNEL_DISPLAY_ROLE_LABELS.pilot);
    assert.equal(eliteFallback.gradeLabel, PERSONNEL_DISPLAY_ROLE_LABELS.elitePilot);

    assert.equal(
      mapPersonnelClientRoleLabel(true).label,
      PERSONNEL_DISPLAY_ROLE_LABELS.enterpriseClient,
    );
    assert.equal(
      mapPersonnelClientRoleLabel(false).label,
      PERSONNEL_DISPLAY_ROLE_LABELS.client,
    );
  });
});
