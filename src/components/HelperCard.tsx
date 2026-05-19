import { Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BadgeCheck, MapPin, Briefcase, Building2 } from "lucide-react";
import type { HelperWithProfile } from "@/lib/types";

interface Props {
  helper: HelperWithProfile;
  matchScore?: number | null;
  canRequest: boolean;
  blockedReason?: string;
}

export function HelperCard({ helper, matchScore, canRequest, blockedReason }: Props) {
  const name = helper.full_name ?? "Unnamed helper";
  const location = helper.location;
  const unavailable = helper.availability_status !== "Available";

  return (
    <Card className="flex flex-col gap-4 p-5 shadow-[var(--shadow-soft)] transition hover:shadow-[var(--shadow-card)]">
      <CardHeader className="p-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold">{name}</h3>
            <p className="text-sm text-muted-foreground">
              {helper.job_title}
              {helper.company ? ` · ${helper.company}` : ""}
            </p>
          </div>
          {typeof matchScore === "number" && (
            <span className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
              {matchScore}% match
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 p-0">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {helper.industry && (
            <span className="inline-flex items-center gap-1">
              <Briefcase className="h-3.5 w-3.5" /> {helper.industry}
            </span>
          )}
          {helper.company && (
            <span className="inline-flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" /> {helper.company}
            </span>
          )}
          {location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {location}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(helper.help_offered ?? []).map((h) => (
            <Badge key={h} variant="secondary" className="font-normal">
              {h}
            </Badge>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 pt-2">
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={
                helper.availability_status === "Available"
                  ? "border-success/40 text-success"
                  : "border-muted-foreground/30 text-muted-foreground"
              }
            >
              {helper.availability_status}
            </Badge>
            <Badge variant="outline" className="gap-1">
              <BadgeCheck
                className={`h-3.5 w-3.5 ${helper.verified_status ? "text-primary" : "text-muted-foreground"}`}
              />
              {helper.verified_status ? "Verified" : "Unverified"}
            </Badge>
          </div>
          {canRequest && !unavailable ? (
            <Button asChild size="sm">
              <Link
                to="/request/$helperProfileId"
                params={{ helperProfileId: helper.helper_profile_id }}
              >
                Request help
              </Link>
            </Button>
          ) : (
            <Button size="sm" disabled title={blockedReason}>
              Request help
            </Button>
          )}
        </div>
        {blockedReason && (
          <p className="text-right text-xs text-muted-foreground">{blockedReason}</p>
        )}
      </CardContent>
    </Card>
  );
}
