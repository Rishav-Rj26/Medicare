import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronsRight, Medal, MousePointer2Off } from "lucide-react";
import { homeDoctorsStyles } from "../assets/dummyStyles";
import { API_BASE } from "../utils/api";

const HomeDoctors = ({ previewCount = 8 }) => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDoctors = useCallback(async (signal) => {
    try {
      const res = await fetch(`${API_BASE}/api/doctors`, { signal });
      const json = await res.json().catch(() => null);
      if (signal?.aborted) return;
      if (!res.ok) {
        throw new Error(
          (json && json.message) || `Failed to load doctors (${res.status})`
        );
      }

      const items = (json && (json.data || json)) || [];
      const normalized = (Array.isArray(items) ? items : []).map((doctor) => {
        const available =
          typeof doctor.availability === "string"
            ? doctor.availability.toLowerCase() === "available"
            : typeof doctor.available === "boolean"
              ? doctor.available
              : doctor.availability === true;
        return {
          id: doctor._id || doctor.id,
          name: doctor.name || "Unknown",
          specialization: doctor.specialization || "",
          image:
            doctor.imageUrl ||
            doctor.image ||
            doctor.imageSmall ||
            doctor.imageSrc ||
            "",
          experience:
            doctor.experience === 0 || doctor.experience
              ? String(doctor.experience)
              : "",
          fee: doctor.fee ?? doctor.price ?? 0,
          available,
          raw: doctor,
        };
      });
      setDoctors(normalized);
      setError("");
    } catch (err) {
      if (err.name === "AbortError") return;
      console.error("load doctors error:", err);
      setError(err.message || "Network error while loading doctors.");
      setDoctors([]);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => fetchDoctors(controller.signal));
    return () => controller.abort();
  }, [fetchDoctors]);

  const retry = () => {
    setLoading(true);
    setError("");
    fetchDoctors();
  };

  const preview = doctors.slice(0, previewCount);

  return (
    <section className={homeDoctorsStyles.section}>
      <div className={homeDoctorsStyles.container}>
        <div className={homeDoctorsStyles.header}>
          <h2 className={homeDoctorsStyles.title}>
            Our Medical <span className={homeDoctorsStyles.titleSpan}>Team</span>
          </h2>
          <p className={homeDoctorsStyles.subtitle}>
            Book consultations directly with experienced specialists across
            trusted departments.
          </p>
        </div>

        {/* error / retry */}
        {error ? (
          <div className={homeDoctorsStyles.errorContainer}>
            <div className={homeDoctorsStyles.errorText}>{error}</div>
            <button
              type="button"
              onClick={retry}
              className={homeDoctorsStyles.retryButton}
            >
              Retry
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className={homeDoctorsStyles.skeletonGrid}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={homeDoctorsStyles.skeletonCard}>
                <div className={homeDoctorsStyles.skeletonImage} />
                <div className={homeDoctorsStyles.skeletonText1} />
                <div className={homeDoctorsStyles.skeletonText2} />
                <div className={homeDoctorsStyles.skeletonButton} />
              </div>
            ))}
          </div>
        ) : !error && preview.length === 0 ? (
          <div className="text-center py-10 text-emerald-800 font-medium">
            No doctors available right now. Please check back soon.
          </div>
        ) : (
          <div className={homeDoctorsStyles.doctorsGrid}>
            {preview.map((doctor) => (
              <article key={doctor.id} className={homeDoctorsStyles.article}>
                {doctor.available ? (
                  <Link
                    to={`/doctors/${doctor.id}`}
                    state={{ doctor: doctor.raw || doctor }}
                  >
                    <div className={homeDoctorsStyles.imageContainerAvailable}>
                      <img
                        src={doctor.image || "/placeholder-doctor.jpg"}
                        alt={doctor.name}
                        loading="lazy"
                        className={homeDoctorsStyles.image}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/placeholder-doctor.jpg";
                        }}
                      />
                    </div>
                  </Link>
                ) : (
                  <div className={homeDoctorsStyles.imageContainerUnavailable}>
                    <img
                      src={doctor.image || "/placeholder-doctor.jpg"}
                      alt={doctor.name}
                      loading="lazy"
                      className={homeDoctorsStyles.image}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/placeholder-doctor.jpg";
                      }}
                    />
                    <span className={homeDoctorsStyles.unavailableBadge}>
                      Unavailable
                    </span>
                  </div>
                )}

                <div className={homeDoctorsStyles.cardBody}>
                  <h3 className={homeDoctorsStyles.doctorName}>
                    {doctor.name}
                  </h3>
                  <p className={homeDoctorsStyles.specialization}>
                    {doctor.specialization || "Specialist"}
                  </p>

                  <div className={homeDoctorsStyles.experienceContainer}>
                    <span className={homeDoctorsStyles.experienceBadge}>
                      <Medal className="w-4 h-4 text-emerald-600" />
                      {doctor.experience
                        ? `${doctor.experience} yrs exp`
                        : "Experienced"}
                    </span>
                    <span className="font-semibold text-emerald-700">
                      ₹{doctor.fee}
                    </span>
                  </div>

                  <div className={homeDoctorsStyles.buttonContainer}>
                    {doctor.available ? (
                      <Link
                        to={`/doctors/${doctor.id}`}
                        state={{ doctor: doctor.raw || doctor }}
                        className={homeDoctorsStyles.buttonAvailable}
                      >
                        <ChevronsRight className="w-4 h-4" />
                        Book Now
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className={homeDoctorsStyles.buttonUnavailable}
                      >
                        <MousePointer2Off className="w-4 h-4" />
                        Not Available
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <style>{homeDoctorsStyles.customCSS}</style>
    </section>
  );
};

export default HomeDoctors;
