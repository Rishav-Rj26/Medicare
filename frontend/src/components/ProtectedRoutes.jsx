import { Navigate, Outlet, useParams } from "react-router-dom";
import { useAuth, useUser } from "@clerk/react";
import {
  clearDoctorToken,
  getDoctorIdFromToken,
  getDoctorToken,
} from "../utils/api";
import DoctorNavbar from "../doctor/Navbar";

export function ProtectedDoctorRoute() {
  const { id } = useParams();
  const token = getDoctorToken();
  const tokenDoctorId = getDoctorIdFromToken(token);

  if (!token || !tokenDoctorId) {
    if (token) clearDoctorToken();
    return <Navigate to="/doctor-admin/login" replace />;
  }

  if (id && id !== tokenDoctorId) {
    return <Navigate to={`/doctor-admin/${tokenDoctorId}`} replace />;
  }

  return (
    <>
      <DoctorNavbar />
      <Outlet />
    </>
  );
}

export function DoctorPortalRedirect() {
  const tokenDoctorId = getDoctorIdFromToken(getDoctorToken());
  return (
    <Navigate
      to={tokenDoctorId ? `/doctor-admin/${tokenDoctorId}` : "/doctor-admin/login"}
      replace
    />
  );
}

export function ProtectedAdminRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center text-emerald-700 font-serif">
        Checking permissions...
      </div>
    );
  }

  if (!isSignedIn) {
    return <Navigate to="/" replace />;
  }

  const role = user?.publicMetadata?.role;
  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return children || <Outlet />;
}
