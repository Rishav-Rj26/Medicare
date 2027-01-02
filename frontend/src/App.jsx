import { lazy, Suspense } from "react";
import { Outlet, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
const Home = lazy(() => import("./pages/Home"));
const DoctorsPage = lazy(() => import("./components/DoctorsPage"));
const DoctorDetail = lazy(() => import("./pages/DoctorDetail"));
const ServicePage = lazy(() => import("./components/ServicePage"));
const ServiceDetailPage = lazy(() => import("./pages/ServiceDetailPage"));
const AppointmentPage = lazy(() => import("./components/AppointmentPage"));
const ContactPage = lazy(() => import("./components/ContactPage"));
const LoginPage = lazy(() => import("./components/LoginPage"));
const DashboardPage = lazy(() => import("./doctor/DashboardPage"));
const ListPage = lazy(() => import("./doctor/ListPage"));
const EditProfilePage = lazy(() => import("./doctor/EditProfilePage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const DoctorPortalRedirect = lazy(() =>
  import("./components/ProtectedRoutes").then((module) => ({
    default: module.DoctorPortalRedirect,
  }))
);
const ProtectedAdminRoute = lazy(() =>
  import("./components/ProtectedRoutes").then((module) => ({
    default: module.ProtectedAdminRoute,
  }))
);
const ProtectedDoctorRoute = lazy(() =>
  import("./components/ProtectedRoutes").then((module) => ({
    default: module.ProtectedDoctorRoute,
  }))
);

function PageLoading() {
  return (
    <main
      className="flex min-h-[50vh] items-center justify-center px-6 py-16"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">Loading page</span>
      <div
        aria-hidden="true"
        className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-700"
      />
    </main>
  );
}

function PublicLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
      <Footer />
    </>
  );
}

const App = () => {
  return (
    <div>
      <Toaster position="top-center" />
      <Suspense fallback={<PageLoading />}>
        <Routes>
          {/* Home (assembles its own sections including Navbar & Footer) */}
          <Route path="/" element={<Home />} />

          {/* Public Patient Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/doctors" element={<DoctorsPage />} />
            <Route path="/services" element={<ServicePage />} />
            <Route path="/appointments" element={<AppointmentPage />} />
            <Route path="/contact" element={<ContactPage />} />
          </Route>

          {/* Dedicated Detail Pages */}
          <Route path="/doctors/:id" element={<DoctorDetail />} />
          <Route path="/services/:id" element={<ServiceDetailPage />} />

          {/* Doctor Admin Auth & Protected Portal Routes */}
          <Route path="/doctor-admin" element={<DoctorPortalRedirect />} />
          <Route path="/doctor-admin/login" element={<LoginPage />} />
          <Route path="/doctor-admin/:id" element={<ProtectedDoctorRoute />}>
            <Route index element={<DashboardPage />} />
            <Route path="appointments" element={<ListPage />} />
            <Route path="profile/edit" element={<EditProfilePage />} />
          </Route>

          {/* Protected Admin Route */}
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <DoctorPortalRedirect />
              </ProtectedAdminRoute>
            }
          />

          {/* 404 Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </div>
  );
};

export default App;
