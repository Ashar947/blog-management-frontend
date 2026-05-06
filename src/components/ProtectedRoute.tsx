import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth, AppRole } from "@/context/AuthContext";

export const ProtectedRoute = ({
  children,
  requiredRole,
}: {
  children: ReactNode;
  requiredRole?: AppRole;
}) => {
  const { user, role, loading } = useAuth();
  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  if (!user) return <Navigate to="/auth" replace />;
  if (requiredRole === "ADMIN" && role !== "ADMIN")
    return <Navigate to="/dashboard" replace />;
  if (requiredRole === "AUTHOR" && !(role === "ADMIN" || role === "AUTHOR"))
    return <Navigate to="/" replace />;
  return <>{children}</>;
};
