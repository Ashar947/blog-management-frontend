import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { PenLine, LogOut, LayoutDashboard } from "lucide-react";

export const Navbar = () => {
  const { user, profile, role, signOut, isAuthor } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-hero shadow-elegant">
            <PenLine className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display text-2xl font-bold tracking-tight">
            Blog Management
          </span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link
            to="/"
            className="hidden px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground sm:block"
          >
            Blog
          </Link>
          {user ? (
            <>
              {isAuthor && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/dashboard")}
                >
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  Dashboard
                </Button>
              )}
              <span className="hidden text-sm text-muted-foreground sm:inline">
                {profile?.name} ·{" "}
                <span className="capitalize text-primary">{role}</span>
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await signOut();
                  navigate("/");
                }}
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button onClick={() => navigate("/auth")} size="sm">
              Sign in
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
};
