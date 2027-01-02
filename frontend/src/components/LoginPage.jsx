import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import logo from "../assets/logo.png";
import { loginPageStyles, toastStyles } from "../assets/dummyStyles";
import { API_BASE, setDoctorToken } from "../utils/api";

const LoginPage = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;

    if (!email.trim() || !password) {
      toast.error("Email and password are required", {
        style: toastStyles.errorToast,
      });
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`${API_BASE}/api/doctors/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const json = await res.json().catch(() => null);

      if (!res.ok) {
        toast.error(json?.message || "Login failed", {
          duration: 4000,
          style: toastStyles.errorToast,
        });
        setBusy(false);
        return;
      }

      const token = json?.token || json?.data?.token;
      if (!token) {
        toast.error("Authentication token missing", {
          style: toastStyles.errorToast,
        });
        setBusy(false);
        return;
      }

      const doctorId =
        json?.data?._id || json?.doctor?._id || json?.data?.doctor?._id;
      if (!doctorId) {
        toast.error("Doctor ID missing from server response", {
          style: toastStyles.errorToast,
        });
        setBusy(false);
        return;
      }

      setDoctorToken(token);
      toast.success("Login successful — redirecting...", {
        style: toastStyles.successToast,
      });
      setTimeout(() => {
        navigate(`/doctor-admin/${doctorId}`);
      }, 700);
    } catch (err) {
      console.error("login error", err);
      toast.error("Network error during login", {
        style: toastStyles.errorToast,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={loginPageStyles.mainContainer}>
      <Link to="/" className={loginPageStyles.backButton}>
        <ArrowLeft className={loginPageStyles.backButtonIcon} />
        <span>Back to Home</span>
      </Link>

      <div className={loginPageStyles.loginCard}>
        <div className={loginPageStyles.logoContainer}>
          <img
            src={logo}
            alt="Medicare Logo"
            className={loginPageStyles.logo}
          />
        </div>

        <h1 className={loginPageStyles.title}>Doctor Portal</h1>
        <p className={loginPageStyles.subtitle}>
          Sign in to manage appointments, schedule, and profile
        </p>

        <form onSubmit={handleSubmit} className={loginPageStyles.form}>
          <label htmlFor="doctor-email" className="sr-only">
            Doctor email
          </label>
          <input
            id="doctor-email"
            type="email"
            required
            placeholder="Doctor Email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={loginPageStyles.input}
          />

          <label htmlFor="doctor-password" className="sr-only">
            Password
          </label>
          <input
            id="doctor-password"
            type="password"
            required
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={loginPageStyles.input}
          />

          <button
            type="submit"
            disabled={busy}
            aria-busy={busy}
            className={`${loginPageStyles.submitButton} disabled:opacity-60 cursor-pointer`}
          >
            {busy ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
