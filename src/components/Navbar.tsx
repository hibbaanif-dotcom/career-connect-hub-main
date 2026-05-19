import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Bridge } from "./Bridge";

export function Navbar() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Bridge className="h-6 w-6 text-primary" />
          <span className="text-lg">CareerBridge</span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-4">
          <Link
            to="/helpers"
            className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:inline"
            activeProps={{ className: "text-foreground" }}
          >
            Browse helpers
          </Link>
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:inline"
                activeProps={{ className: "text-foreground" }}
              >
                Dashboard
              </Link>
              <Link
                to="/profile"
                className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:inline"
                activeProps={{ className: "text-foreground" }}
              >
                Edit profile
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await signOut();
                  navigate({ to: "/" });
                }}
              >
                Sign out
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => navigate({ to: "/auth" })}>
              {profile ? "Dashboard" : "Sign in"}
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
