import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth, useClerk } from "@clerk/react";
import toast from "react-hot-toast";
import {
  Bell,
  CalendarDays,
  CheckCircle,
  Clock,
  CreditCard,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  appointmentPageStyles,
  badgeStyles,
  cardStyles,
  iconSize,
} from "../assets/dummyStyles";
import { API } from "../utils/api";

function pad(n) {
  return String(n ?? 0).padStart(2, "0");
}

function parseDateTime(dateStr, timeStr) {
  const fast = new Date(`${dateStr} ${timeStr}`);
  if (!isNaN(fast)) return fast;

  const parts = (dateStr || "").split(" ");
  if (parts.length === 3) {
    const [d, m, y] = parts;
    const months = {
      Jan: 0,
      Feb: 1,
      Mar: 2,
      Apr: 3,
      May: 4,
      Jun: 5,
      Jul: 6,
      Aug: 7,
      Sep: 8,
      Oct: 9,
      Nov: 10,
      Dec: 11,
    };
    const month = months[m];
    const [t, ampm] = (timeStr || "").split(" ");
    let [hh, mm] = (t || "0:00").split(":");
    hh = Number(hh || 0);
    mm = Number(mm || 0);

    if (ampm === "PM" && hh !== 12) hh += 12;
    if (ampm === "AM" && hh === 12) hh = 0;

    return new Date(Number(y), month, Number(d), hh, mm);
  }

  const iso = new Date(dateStr);
  if (!isNaN(iso)) return iso;
  return new Date();
}

function computeStatus(item) {
  const now = new Date();
  if (!item) return "Pending";

  if (item.status === "Canceled") return "Canceled";
  if (item.status === "Rescheduled") {
    if (
      item.rescheduledTo &&
      item.rescheduledTo.date &&
      item.rescheduledTo.time
    ) {
      const dt = parseDateTime(
        item.rescheduledTo.date,
        item.rescheduledTo.time
      );
      if (now >= dt) return "Completed";
    }
    return "Rescheduled";
  }
  if (item.status === "Completed") return "Completed";
  if (item.status === "Confirmed") {
    const dtConfirmed = parseDateTime(item.date, item.time);
    if (now >= dtConfirmed) return "Completed";
    return "Confirmed";
  }
  if (item.status === "Pending") {
    const dtPending = parseDateTime(item.date, item.time);
    if (now >= dtPending) return "Completed";
    return "Pending";
  }

  const dt = parseDateTime(item.date, item.time);
  if (now >= dt) return "Completed";
  return item.confirmed ? "Confirmed" : "Pending";
}

const PaymentBadge = ({ payment }) => {
  return payment === "Online" ? (
    <span className={badgeStyles.paymentBadge.online}>
      <CreditCard className={iconSize.small} /> Online
    </span>
  ) : (
    <span className={badgeStyles.paymentBadge.cash}>
      <Wallet className={iconSize.small} /> Cash
    </span>
  );
};

const StatusBadge = ({ itemStatus }) => {
  if (itemStatus === "Completed")
    return (
      <span className={badgeStyles.statusBadge.completed}>
        <CheckCircle className={iconSize.small} /> Completed
      </span>
    );

  if (itemStatus === "Confirmed")
    return (
      <span className={badgeStyles.statusBadge.confirmed}>
        <Bell className={iconSize.small} /> Confirmed
      </span>
    );

  if (itemStatus === "Pending")
    return (
      <span className={badgeStyles.statusBadge.pending}>
        <Clock className={iconSize.small} /> Pending
      </span>
    );

  if (itemStatus === "Canceled")
    return (
      <span className={badgeStyles.statusBadge.canceled}>
        <XCircle className={iconSize.small} /> Canceled
      </span>
    );

  return (
    <span className={badgeStyles.statusBadge.default}>
      <CalendarDays className={iconSize.small} /> Rescheduled
    </span>
  );
};

const AppointmentPage = () => {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const clerk = useClerk();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingServices, setLoadingServices] = useState(false);

  const [doctorAppts, setDoctorAppts] = useState([]);
  const [serviceAppts, setServiceAppts] = useState([]);
  const [error, setError] = useState(null);
  const [cancelingId, setCancelingId] = useState(null);

  const loadDoctorAppointments = useCallback(async () => {
    if (!isLoaded || !isSignedIn) {
      setDoctorAppts([]);
      return;
    }
    setLoadingDoctors(true);
    setError(null);

    try {
      const token = await getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const resp = await API.get("/api/appointments/me", { headers });

      const fetched =
        resp?.data?.appointments ?? resp?.data?.data ?? resp?.data ?? [];
      const arr = Array.isArray(fetched) ? fetched : [];

      const doctors = arr.filter((a) => {
        return (
          (a.doctorId !== undefined && a.doctorId !== null) ||
          !!a.doctorName ||
          !a.serviceId
        );
      });

      setDoctorAppts(doctors);
    } catch (err) {
      console.error(
        "Error calling /api/appointments/me:",
        err?.response?.data || err.message || err
      );
      setError(
        err?.response?.data?.message || "Failed to load doctor appointments."
      );
      setDoctorAppts([]);
    } finally {
      setLoadingDoctors(false);
    }
  }, [isLoaded, isSignedIn, getToken]);

  const loadServiceAppointments = useCallback(async () => {
    if (!isLoaded || !isSignedIn) {
      setServiceAppts([]);
      return;
    }
    setLoadingServices(true);

    try {
      const token = await getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const resp = await API.get("/api/service-appointments/me", { headers });

      const fetched =
        resp?.data?.appointments ?? resp?.data?.data ?? resp?.data ?? [];
      const arr = Array.isArray(fetched) ? fetched : [];
      setServiceAppts(arr);
    } catch (err) {
      console.error(
        "Error calling /api/service-appointments/me:",
        err?.response?.data || err.message || err
      );
      setError((prev) =>
        prev
          ? `${prev} | Failed to load service appointments.`
          : err?.response?.data?.message ||
            "Failed to load service appointments."
      );
      setServiceAppts([]);
    } finally {
      setLoadingServices(false);
    }
  }, [isLoaded, isSignedIn, getToken]);

  // Confirm Stripe Checkout return if ?session_id= is present
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const sessionId = searchParams.get("session_id");
    const paymentStatus = searchParams.get("payment_status");
    const type = searchParams.get("type");

    if (!sessionId && !paymentStatus) return;

    let cancelled = false;
    async function confirmAndRefresh() {
      if (sessionId && paymentStatus === "Paid") {
        try {
          const token = await getToken();
          const headers = token ? { Authorization: `Bearer ${token}` } : {};
          const endpoint =
            type === "service"
              ? `/api/service-appointments/confirm?session_id=${encodeURIComponent(sessionId)}`
              : `/api/appointments/confirm?session_id=${encodeURIComponent(sessionId)}`;
          await API.get(endpoint, { headers });
          if (!cancelled) {
            toast.success("Payment verified and appointment confirmed!");
          }
        } catch (err) {
          console.error("Stripe confirmation error:", err);
          if (!cancelled) {
            toast.error("Could not verify payment status yet.");
          }
        }
      } else if (paymentStatus === "Canceled") {
        toast.error("Payment was canceled.");
      }

      if (!cancelled) {
        setSearchParams({}, { replace: true });
        loadDoctorAppointments();
        loadServiceAppointments();
      }
    }

    confirmAndRefresh();
    return () => {
      cancelled = true;
    };
  }, [
    isLoaded,
    isSignedIn,
    searchParams,
    setSearchParams,
    getToken,
    loadDoctorAppointments,
    loadServiceAppointments,
  ]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setDoctorAppts([]);
      setServiceAppts([]);
      return;
    }
    loadDoctorAppointments();
    loadServiceAppointments();
  }, [isLoaded, isSignedIn, loadDoctorAppointments, loadServiceAppointments]);

  const handleCancel = async (id, kind) => {
    if (cancelingId) return;
    setCancelingId(id);
    try {
      const token = await getToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const url =
        kind === "service"
          ? `/api/service-appointments/${encodeURIComponent(id)}/cancel`
          : `/api/appointments/${encodeURIComponent(id)}/cancel`;
      await API.patch(url, {}, { headers });
      toast.success("Appointment canceled.");
      if (kind === "service") {
        await loadServiceAppointments();
      } else {
        await loadDoctorAppointments();
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to cancel appointment."
      );
    } finally {
      setCancelingId(null);
    }
  };

  function normalizeRescheduled(rt) {
    if (!rt) return null;
    if (rt.date && rt.time) return { date: rt.date, time: rt.time };
    if (
      rt.date &&
      (rt.hour !== undefined || rt.minute !== undefined || rt.ampm)
    ) {
      const hour = rt.hour ?? 0;
      const minute = rt.minute ?? 0;
      const ampm = rt.ampm ?? "";
      return { date: rt.date, time: `${hour}:${pad(minute)} ${ampm}` };
    }
    return {
      date: rt.date || rt?.dateString || "",
      time:
        rt.time ||
        (rt.hour
          ? `${rt.hour}:${pad(rt.minute || 0)} ${rt.ampm || ""}`
          : rt?.timeString || ""),
    };
  }

  const appointmentData = useMemo(() => {
    return doctorAppts
      .map((a) => {
        const id = a._id || a.id || String(a._id || "");
        const doctorObj =
          typeof a.doctorId === "object" && a.doctorId ? a.doctorId : {};
        const image =
          doctorObj.imageUrl ||
          doctorObj.image ||
          doctorObj.avatar ||
          a.doctorImageUrl ||
          a.doctorImage?.url ||
          a.doctorImage ||
          "";
        const doctorName =
          (doctorObj.name && String(doctorObj.name).trim()) ||
          (a.doctorName && String(a.doctorName).trim()) ||
          (a.doctor && String(a.doctor).trim()) ||
          "Doctor";

        const patientName = a.patientName || a.patient || "Patient";
        const specialization =
          doctorObj.specialization ||
          a.speciality ||
          a.specialization ||
          "Specialist";
        const experience = doctorObj.experience || a.experience || "";
        const date = a.date || "";
        let time = a.time || "";

        if (!time) {
          if (a.hour !== undefined && a.minute !== undefined && a.ampm) {
            time = `${a.hour}:${pad(a.minute)} ${a.ampm}`;
          } else if (a.hour !== undefined && a.ampm) {
            time = `${a.hour}:00 ${a.ampm}`;
          }
        }

        const payment = (a.payment && a.payment.method) || "Cash";
        const status =
          a.status ||
          (a.payment && a.payment.status === "Paid" ? "Confirmed" : "Pending");
        const rescheduledTo = normalizeRescheduled(
          a.rescheduledTo || {
            date: a.rescheduledDate,
            time: a.rescheduledTime,
          }
        );

        return {
          id,
          image,
          doctor: doctorName,
          patientName,
          specialization,
          experience,
          date,
          time,
          payment,
          status,
          rescheduledTo,
        };
      })
      .map((x) => ({ ...x, status: computeStatus(x) }));
  }, [doctorAppts]);

  const serviceData = useMemo(() => {
    return serviceAppts
      .map((s) => {
        const id = s._id || s.id || String(s._id || "");
        const svc =
          typeof s.serviceId === "object" && s.serviceId ? s.serviceId : {};
        const image =
          svc.imageUrl ||
          svc.image ||
          svc.imageSmall ||
          s.serviceImageUrl ||
          s.serviceImage?.url ||
          s.serviceImage ||
          "";
        const name = s.serviceName || svc.name || svc.title || "Service";
        const patientName = s.patientName || s.patient || "Patient";
        const price = s.fees ?? s.amount ?? s.price ?? 0;
        const date = s.date || "";
        let time = s.time || "";
        if (!time) {
          if (s.hour !== undefined && s.minute !== undefined && s.ampm) {
            time = `${s.hour}:${pad(s.minute)} ${s.ampm}`;
          } else if (s.hour !== undefined && s.ampm) {
            time = `${s.hour}:00 ${s.ampm}`;
          }
        }

        const payment = (s.payment && s.payment.method) || "Cash";
        const status =
          s.status ||
          (s.payment && s.payment.status === "Paid" ? "Confirmed" : "Pending");

        const rescheduledTo = normalizeRescheduled(s.rescheduledTo || null);

        return {
          id,
          image,
          name,
          patientName,
          price,
          date,
          time,
          payment,
          status,
          rescheduledTo,
        };
      })
      .map((x) => ({ ...x, status: computeStatus(x) }));
  }, [serviceAppts]);

  if (!isLoaded) {
    return (
      <div className={appointmentPageStyles.pageContainer}>
        <p className={appointmentPageStyles.loadingText}>
          Checking authentication...
        </p>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className={appointmentPageStyles.pageContainer}>
        <div className={`${appointmentPageStyles.maxWidthContainer} text-center py-16`}>
          <h1 className={appointmentPageStyles.doctorTitle}>My Appointments</h1>
          <p className={appointmentPageStyles.emptyStateText}>
            Please sign in to view and manage your doctor and service
            appointments.
          </p>
          <button
            type="button"
            onClick={() => clerk.openSignIn()}
            className="mt-4 px-6 py-2.5 rounded-full bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={appointmentPageStyles.pageContainer}>
      <div className={appointmentPageStyles.maxWidthContainer}>
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-center">
            <p className="text-sm font-medium">{error}</p>
            <button
              type="button"
              onClick={() => {
                loadDoctorAppointments();
                loadServiceAppointments();
              }}
              className="mt-2 px-4 py-1.5 rounded-full bg-rose-600 text-white text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        )}

        {/* Doctor Appointments */}
        <h1 className={appointmentPageStyles.doctorTitle}>
          Doctor Appointments
        </h1>

        {loadingDoctors ? (
          <p className={appointmentPageStyles.loadingText}>
            Loading doctor appointments...
          </p>
        ) : appointmentData.length === 0 ? (
          <p className={appointmentPageStyles.emptyStateText}>
            No doctor appointments booked yet.
          </p>
        ) : (
          <div className={appointmentPageStyles.doctorGrid}>
            {appointmentData.map((item) => {
              const canCancel =
                item.status !== "Completed" && item.status !== "Canceled";
              return (
                <div key={item.id} className={cardStyles.doctorCard}>
                  <div className={cardStyles.doctorImageContainer}>
                    <img
                      src={item.image || "/placeholder-doctor.png"}
                      alt={item.doctor}
                      className={cardStyles.image}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/placeholder-doctor.png";
                      }}
                    />
                  </div>

                  <h3 className={cardStyles.doctorName}>{item.doctor}</h3>
                  <p className={cardStyles.specialization}>
                    {item.specialization}
                  </p>

                  <p className={cardStyles.dateContainer}>
                    <CalendarDays className={iconSize.medium} /> {item.date}
                  </p>
                  <p className={cardStyles.timeContainer}>
                    <Clock className={iconSize.medium} /> {item.time}
                  </p>

                  <div className={cardStyles.badgesContainer}>
                    <PaymentBadge payment={item.payment} />
                    <StatusBadge itemStatus={item.status} />
                  </div>

                  {item.status === "Rescheduled" && item.rescheduledTo ? (
                    <div className={cardStyles.rescheduledText}>
                      Rescheduled to{" "}
                      <span className={cardStyles.rescheduledSpan}>
                        {item.rescheduledTo.date} : {item.rescheduledTo.time}
                      </span>
                    </div>
                  ) : null}

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancelingId === item.id}
                      onClick={() => handleCancel(item.id, "doctor")}
                      className="mt-4 w-full py-1.5 rounded-full text-xs font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50 transition disabled:opacity-50"
                    >
                      {cancelingId === item.id ? "Canceling..." : "Cancel"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Service Appointments */}
        <h2 className={appointmentPageStyles.serviceTitle}>
          Service Appointments
        </h2>

        {loadingServices ? (
          <p className={appointmentPageStyles.serviceLoadingText}>
            Loading service appointments...
          </p>
        ) : serviceData.length === 0 ? (
          <p className={appointmentPageStyles.serviceEmptyStateText}>
            No service appointments booked yet.
          </p>
        ) : (
          <div className={appointmentPageStyles.serviceGrid}>
            {serviceData.map((srv) => {
              const canCancel =
                srv.status !== "Completed" && srv.status !== "Canceled";
              return (
                <div key={srv.id} className={cardStyles.serviceCard}>
                  <div className={cardStyles.serviceImageContainer}>
                    <img
                      src={srv.image || "/placeholder-service.png"}
                      alt={srv.name}
                      className={cardStyles.image}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/placeholder-service.png";
                      }}
                    />
                  </div>

                  <h3 className={cardStyles.serviceName}>{srv.name}</h3>

                  <p className={cardStyles.price}>₹{srv.price}</p>

                  <p className={cardStyles.serviceDateContainer}>
                    <CalendarDays className={iconSize.medium} /> {srv.date}
                  </p>

                  <p className={cardStyles.serviceTimeContainer}>
                    <Clock className={iconSize.medium} /> {srv.time}
                  </p>

                  <div className={cardStyles.badgesContainer}>
                    <PaymentBadge payment={srv.payment} />
                    <StatusBadge itemStatus={srv.status} />
                  </div>

                  {srv.status === "Rescheduled" && srv.rescheduledTo ? (
                    <div className={cardStyles.serviceRescheduledText}>
                      Rescheduled to{" "}
                      <span className={cardStyles.rescheduledSpan}>
                        {srv.rescheduledTo.date} : {srv.rescheduledTo.time}
                      </span>
                    </div>
                  ) : null}

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancelingId === srv.id}
                      onClick={() => handleCancel(srv.id, "service")}
                      className="mt-4 w-full py-1.5 rounded-full text-xs font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50 transition disabled:opacity-50"
                    >
                      {cancelingId === srv.id ? "Canceling..." : "Cancel"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AppointmentPage;
