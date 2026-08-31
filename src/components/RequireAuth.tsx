import type { ReactElement } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import type { Principal } from "@/lib/api";

interface RequireAuthProps {
  children: ReactElement;
  roles?: Array<Principal["role"]>;
}

const RequireAuth = ({ children, roles }: RequireAuthProps) => {
  const { principal, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Verificando sessão…</div>;
  }
  if (!principal) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (roles && !roles.includes(principal.role)) {
    return (
      <div className="p-10 text-center text-sm text-rose-600">
        Sua conta ({principal.role}) não tem permissão para acessar esta página.
      </div>
    );
  }
  return children;
};

export default RequireAuth;
