import type { HelperWithProfile, SeekerProfile } from "./types";

const norm = (s?: string | null) => (s ?? "").trim().toLowerCase();

export function calcMatchScore(
  seeker: SeekerProfile | null | undefined,
  helper: HelperWithProfile | null | undefined,
): number {
  if (!seeker || !helper) return 0;
  let score = 0;

  if (norm(seeker.target_industry) && norm(seeker.target_industry) === norm(helper.industry)) {
    score += 30;
  }

  const needs = (seeker.help_needed ?? []).map(norm);
  const offered = (helper.help_offered ?? []).map(norm);
  if (needs.some((n) => n && offered.includes(n))) {
    score += 40;
  }

  // Location compared via the dedicated helper below; this signature lacks seeker location.

  const target = norm(seeker.target_role);
  if (target) {
    const blob = `${norm(helper.industry)} ${norm(helper.job_title)} ${norm(helper.company)}`;
    if (blob.split(/\s+/).some((tok) => tok && target.includes(tok))) score += 10;
  }

  return Math.min(100, score);
}

// Variant that also takes seeker location (since Profile location lives on profiles table)
export function calcMatchScoreWithLocation(
  seeker: SeekerProfile | null | undefined,
  seekerLocation: string | null | undefined,
  helper: HelperWithProfile | null | undefined,
): number {
  if (!seeker || !helper) return 0;
  let score = 0;
  if (norm(seeker.target_industry) && norm(seeker.target_industry) === norm(helper.industry))
    score += 30;
  const needs = (seeker.help_needed ?? []).map(norm);
  const offered = (helper.help_offered ?? []).map(norm);
  if (needs.some((n) => n && offered.includes(n))) score += 40;
  if (norm(seekerLocation) && norm(seekerLocation) === norm(helper.location)) score += 20;
  const target = norm(seeker.target_role);
  if (target) {
    const blob = `${norm(helper.industry)} ${norm(helper.job_title)} ${norm(helper.company)}`;
    if (blob.split(/\s+/).some((tok) => tok && target.includes(tok))) score += 10;
  }
  return Math.min(100, score);
}
