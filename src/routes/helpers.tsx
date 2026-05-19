import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { LoadingState } from "@/components/LoadingState";
import { EmptyState } from "@/components/EmptyState";
import { HelperCard } from "@/components/HelperCard";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { calcMatchScoreWithLocation } from "@/lib/match-score";
import type { HelperWithProfile } from "@/lib/types";
import { Users } from "lucide-react";

export const Route = createFileRoute("/helpers")({
  component: HelpersPage,
});

function HelpersPage() {
  const { user, profile, seekerProfile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [helpers, setHelpers] = useState<HelperWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [industry, setIndustry] = useState("all");
  const [location, setLocation] = useState("all");
  const [helpType, setHelpType] = useState("all");
  const [company, setCompany] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    let cancel = false;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase.from("helper_browse_profiles").select("*");
      if (cancel) return;
      if (error) setErr(error.message);
      else setHelpers((data ?? []) as HelperWithProfile[]);
      setLoading(false);
    })();
    return () => {
      cancel = true;
    };
  }, [user, authLoading, navigate]);

  const facets = useMemo(() => {
    const get = (fn: (h: HelperWithProfile) => string | null | undefined) =>
      Array.from(new Set(helpers.map(fn).filter(Boolean) as string[])).sort();
    return {
      industries: get((h) => h.industry),
      locations: get((h) => h.location),
      helps: Array.from(new Set(helpers.flatMap((h) => h.help_offered ?? []))).sort(),
      companies: get((h) => h.company),
    };
  }, [helpers]);

  const filtered = useMemo(() => {
    const list = helpers.filter((h) => {
      if (industry !== "all" && h.industry !== industry) return false;
      if (location !== "all" && h.location !== location) return false;
      if (helpType !== "all" && !(h.help_offered ?? []).includes(helpType)) return false;
      if (company !== "all" && h.company !== company) return false;
      if (availability !== "all" && h.availability_status !== availability) return false;
      if (search) {
        const q = search.toLowerCase();
        const blob =
          `${h.full_name ?? ""} ${h.company ?? ""} ${h.job_title ?? ""} ${h.industry ?? ""}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });

    if (profile?.user_type === "seeker" && seekerProfile?.profile_complete) {
      return list
        .map((h) => ({ h, score: calcMatchScoreWithLocation(seekerProfile, profile.location, h) }))
        .sort((a, b) => b.score - a.score)
        .map(({ h }) => h);
    }
    return list;
  }, [
    helpers,
    industry,
    location,
    helpType,
    company,
    availability,
    search,
    profile,
    seekerProfile,
  ]);

  const isHelper = profile?.user_type === "helper";
  const seekerComplete = profile?.user_type === "seeker" && seekerProfile?.profile_complete;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Browse helpers</h1>
            <p className="mt-1 text-muted-foreground">
              People who opted in to offer career support. Send a structured request when there’s a
              fit.
            </p>
          </div>
          {isHelper && (
            <p className="rounded-md border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
              Only seekers can send requests.
            </p>
          )}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Input
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="lg:col-span-2"
          />
          <FilterSel
            value={industry}
            onChange={setIndustry}
            options={facets.industries}
            placeholder="Industry"
          />
          <FilterSel
            value={location}
            onChange={setLocation}
            options={facets.locations}
            placeholder="Location"
          />
          <FilterSel
            value={helpType}
            onChange={setHelpType}
            options={facets.helps}
            placeholder="Help type"
          />
          <FilterSel
            value={company}
            onChange={setCompany}
            options={facets.companies}
            placeholder="Company"
          />
          <FilterSel
            value={availability}
            onChange={setAvailability}
            options={["Available", "Paused", "Full for this week"]}
            placeholder="Availability"
          />
        </div>

        <div className="mt-6">
          {loading ? (
            <LoadingState label="Loading helpers…" />
          ) : err ? (
            <EmptyState title="Something went wrong" description={err} />
          ) : helpers.length === 0 ? (
            <EmptyState
              icon={<Users className="h-8 w-8" />}
              title="No helpers are available yet"
              description="Once helpers create profiles, they’ll appear here."
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No helpers match your filters"
              description="Try clearing some filters."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((h) => {
                const blocked = isHelper
                  ? "Only seekers can send requests."
                  : profile?.user_type === "seeker" && !seekerProfile?.profile_complete
                    ? "Complete your seeker profile to send requests."
                    : h.availability_status !== "Available"
                      ? "This helper is not accepting requests right now."
                      : undefined;
                return (
                  <HelperCard
                    key={h.helper_profile_id}
                    helper={h}
                    canRequest={!!seekerComplete && h.availability_status === "Available"}
                    blockedReason={blocked}
                    matchScore={
                      seekerComplete
                        ? calcMatchScoreWithLocation(seekerProfile!, profile!.location, h)
                        : undefined
                    }
                  />
                );
              })}
            </div>
          )}
          {profile?.user_type === "seeker" && !seekerProfile?.profile_complete && !loading && (
            <p className="mt-4 text-center text-sm text-muted-foreground">
              <Link to="/onboarding/seeker" className="text-primary underline">
                Complete your profile
              </Link>{" "}
              to see match scores and send requests.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterSel({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{placeholder}: All</SelectItem>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
