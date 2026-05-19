import type { Database } from "@/integrations/supabase/types";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type SeekerProfile = Database["public"]["Tables"]["seeker_profiles"]["Row"];
export type HelperProfile = Database["public"]["Tables"]["helper_profiles"]["Row"];
export type HelperBrowseProfile = Database["public"]["Views"]["helper_browse_profiles"]["Row"];
export type RequestRow = Database["public"]["Tables"]["requests"]["Row"];

export type HelperWithProfile = HelperBrowseProfile;
export type SeekerWithProfile = SeekerProfile & { profiles: Profile | null };
export type RequestWithHelper = RequestRow & {
  helper: HelperBrowseProfile | null;
};
export type RequestWithSeeker = RequestRow & {
  seeker_profiles: (SeekerProfile & { profiles: Profile | null }) | null;
};

export const HELP_OPTIONS = ["CV review", "Company insight", "Referral consideration"] as const;
export type HelpOption = (typeof HELP_OPTIONS)[number];

export const AVAILABILITY_OPTIONS = ["Available", "Paused", "Full for this week"] as const;
