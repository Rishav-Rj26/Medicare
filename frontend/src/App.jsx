import { Outlet, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import DoctorsPage from "./components/DoctorsPage";
import DoctorDetail from "./pages/DoctorDetail";
import ServicePage from "./components/ServicePage";
import ServiceDetailPage from "./pages/ServiceDetailPage";
import AppointmentPage from "./components/AppointmentPage";
import ContactPage from "./components/ContactPage";
import LoginPage from "./components/LoginPage";
import DashboardPage from "./doctor/DashboardPage";
import ListPage from "./doctor/ListPage";
import EditProfilePage from "./doctor/EditProfilePage";
import NotFound from "./pages/NotFound";
import {
  DoctorPortalRedirect,
  ProtectedAdminRoute,
  ProtectedDoctorRoute,
} from "./components/ProtectedRoutes";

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
    </div>
  );
};

export default App;
