"use client";

import { useMemo, useState } from "react";
import {
  CAPTAIN_DIRECTORY_PAGE_SIZE,
  CAPTAIN_SORT_OPTIONS,
  type CaptainClubPilot,
  type CaptainSortOption,
} from "@/types/captains-club";
import {
  filterCaptainsClub,
  sortCaptainsClub,
} from "@/lib/pilot/captains-club";
import type { PilotServiceId } from "@/types/pilot";
import { CaptainClubCard } from "./CaptainClubCard";

type CaptainsClubDirectoryProps = {
  captains: CaptainClubPilot[];
  regions: string[];
  specialties: { id: PilotServiceId; label: string }[];
  tiers: { code: string; label: string }[];
  initialRegion?: string | null;
};

export function CaptainsClubDirectory({
  captains,
  regions,
  specialties,
  tiers,
  initialRegion = null,
}: CaptainsClubDirectoryProps) {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<string>(
    initialRegion && regions.includes(initialRegion) ? initialRegion : "all",
  );
  const [specialty, setSpecialty] = useState<PilotServiceId | "all">("all");
  const [tier, setTier] = useState<string>("all");
  const [sortBy, setSortBy] = useState<CaptainSortOption>("highest_rated");
  const [visibleCount, setVisibleCount] = useState(CAPTAIN_DIRECTORY_PAGE_SIZE);

  const filtersActive =
    query.trim().length > 0 ||
    region !== "all" ||
    specialty !== "all" ||
    tier !== "all";

  const filteredCaptains = useMemo(() => {
    const filtered = filterCaptainsClub(
      captains,
      query,
      region === "all" ? null : region,
      specialty === "all" ? null : specialty,
      tier === "all" ? null : tier,
    );
    return sortCaptainsClub(filtered, sortBy);
  }, [captains, query, region, specialty, tier, sortBy]);

  const visibleCaptains = filteredCaptains.slice(0, visibleCount);
  const canViewMore = visibleCount < filteredCaptains.length;

  function resetFilters() {
    setQuery("");
    setRegion("all");
    setSpecialty("all");
    setTier("all");
    setSortBy("highest_rated");
    setVisibleCount(CAPTAIN_DIRECTORY_PAGE_SIZE);
  }

  return (
    <section
      id="captains-directory"
      className="captains-club-directory"
      aria-label="Captain directory"
    >
      <div className="public-container">
        <div className="captains-club-directory-toolbar">
          <label className="captains-club-search">
            <span className="sr-only">Search captains</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setVisibleCount(CAPTAIN_DIRECTORY_PAGE_SIZE);
              }}
              placeholder="Search Captains..."
              className="captains-club-search-input"
            />
          </label>

          <label className="captains-club-select-wrap">
            <span className="sr-only">Filter by region</span>
            <select
              value={region}
              onChange={(event) => {
                setRegion(event.target.value);
                setVisibleCount(CAPTAIN_DIRECTORY_PAGE_SIZE);
              }}
              className="captains-club-select"
            >
              <option value="all">All regions</option>
              {regions.map((entry) => (
                <option key={entry} value={entry}>
                  {entry}
                </option>
              ))}
            </select>
          </label>

          <label className="captains-club-select-wrap">
            <span className="sr-only">Filter by specialty</span>
            <select
              value={specialty}
              onChange={(event) => {
                setSpecialty(event.target.value as PilotServiceId | "all");
                setVisibleCount(CAPTAIN_DIRECTORY_PAGE_SIZE);
              }}
              className="captains-club-select"
            >
              <option value="all">All specialties</option>
              {specialties.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>

          <label className="captains-club-select-wrap">
            <span className="sr-only">Filter by grade</span>
            <select
              value={tier}
              onChange={(event) => {
                setTier(event.target.value);
                setVisibleCount(CAPTAIN_DIRECTORY_PAGE_SIZE);
              }}
              className="captains-club-select"
            >
              <option value="all">All grades</option>
              {tiers.map((entry) => (
                <option key={entry.code} value={entry.code}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>

          <label className="captains-club-select-wrap">
            <span className="sr-only">Sort captains</span>
            <select
              value={sortBy}
              onChange={(event) => {
                setSortBy(event.target.value as CaptainSortOption);
                setVisibleCount(CAPTAIN_DIRECTORY_PAGE_SIZE);
              }}
              className="captains-club-select"
            >
              {CAPTAIN_SORT_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="captains-club-directory-meta">
          <p className="captains-club-directory-count" role="status">
            {captains.length === 0
              ? "No captains listed yet"
              : filteredCaptains.length === captains.length
                ? `${filteredCaptains.length} captain${filteredCaptains.length === 1 ? "" : "s"}`
                : `Showing ${filteredCaptains.length} of ${captains.length} captains`}
          </p>
          {filtersActive ? (
            <button
              type="button"
              className="captains-club-clear-filters"
              onClick={resetFilters}
            >
              Clear filters
            </button>
          ) : null}
        </div>

        {captains.length === 0 ? (
          <div className="captains-club-empty" role="status">
            <p className="captains-club-empty-title">No captains listed yet</p>
            <p className="captains-club-empty-text">
              Approved A-6 Captain (and honorary A-7–A-10) members with an active
              membership appear here automatically.
            </p>
          </div>
        ) : filteredCaptains.length === 0 ? (
          <div className="captains-club-empty" role="status">
            <p className="captains-club-empty-title">No captains match your filters</p>
            <p className="captains-club-empty-text">
              Try adjusting search, region, specialty, or grade filters.
            </p>
          </div>
        ) : (
          <>
            <div className="captains-club-grid">
              {visibleCaptains.map((captain) => (
                <CaptainClubCard key={captain.id} captain={captain} />
              ))}
            </div>
            {canViewMore ? (
              <div className="captains-club-more-wrap">
                <button
                  type="button"
                  className="ras-btn-outline captains-club-more-btn"
                  onClick={() =>
                    setVisibleCount((count) => count + CAPTAIN_DIRECTORY_PAGE_SIZE)
                  }
                >
                  View more
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
