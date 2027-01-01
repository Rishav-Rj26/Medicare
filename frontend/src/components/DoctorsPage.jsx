import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronsRight,
  Medal,
  MousePointer2Off,
  Search,
  X,
} from "lucide-react";
import { doctorsPageStyles } from "../assets/dummyStyles";
import { API_BASE } from "../utils/api";

const DoctorsPage = () => {
  const [allDoctors, setAllDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${API_BASE}/api/doctors`);
        const json = await res.json().catch(() => null);

        if (!res.ok) {
          const msg =
            (json && json.message) || `Failed to load doctors (${res.status})`;
          if (mounted) {
            setError(msg);
            setAllDoctors([]);
            setLoading(false);
          }
          return;
        }

        const items = (json && (json.data || json)) || [];
        const normalized = (Array.isArray(items) ? items : []).map((d) => {
          const id = d._id || d.id;
          const image =
            d.imageUrl || d.image || d.imageSmall || d.imageSrc || "";
          let available;
          if (typeof d.availability === "string") {
            available = d.availability.toLowerCase() === "available";
          } else if (typeof d.available === "boolean") {
            available = d.available;
          } else if (typeof d.availability === "boolean") {
            available = d.availability;
          } else {
            available = d.availability === "Available" || d.available === true;
          }
          return {
            id,
            name: d.name || "Unknown",
            specialization: d.specialization || "",
            image,
            experience:
              d.experience || d.experience === 0 ? String(d.experience) : "—",
            fee: d.fee ?? d.price ?? 0,
            available,
            raw: d,
          };
        });

        if (mounted) {
          setAllDoctors(normalized);
          setError("");
        }
      } catch (err) {
        console.error("load doctors error:", err);
        if (mounted) {
          setError("Network error while loading doctors.");
          setAllDoctors([]);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredDoctors = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return allDoctors;
    return allDoctors.filter(
      (doctor) =>
        (doctor.name || "").toLowerCase().includes(q) ||
        (doctor.specialization || "").toLowerCase().includes(q)
    );
  }, [allDoctors, searchTerm]);

  const displayedDoctors = showAll
    ? filteredDoctors
    : filteredDoctors.slice(0, 8);

  const retry = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/doctors`);
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError((json && json.message) || `Failed to load (${res.status})`);
        setAllDoctors([]);
        return;
      }
      const items = (json && (json.data || json)) || [];
      const normalized = (Array.isArray(items) ? items : []).map((d) => {
        const id = d._id || d.id;
        const image = d.imageUrl || d.image || "";
        let available;
        if (typeof d.availability === "string") {
          available = d.availability.toLowerCase() === "available";
        } else if (typeof d.available === "boolean") {
          available = d.available;
        } else {
          available = d.availability === "Available" || d.available === true;
        }
        return {
          id,
          name: d.name || "Unknown",
          specialization: d.specialization || "",
          image,
          experience: d.experience ?? "—",
          fee: d.fee ?? d.price ?? 0,
          available,
          raw: d,
        };
      });
      setAllDoctors(normalized);
      setError("");
    } catch (e) {
      console.error(e);
      setError("Network error while loading doctors.");
      setAllDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={doctorsPageStyles.mainContainer}>
      <div className={doctorsPageStyles.backgroundShape1} />
      <div className={doctorsPageStyles.backgroundShape2} />

      <div className={doctorsPageStyles.wrapper}>
        <div className={doctorsPageStyles.headerContainer}>
          <h1 className={doctorsPageStyles.headerTitle}>Find Your Doctor</h1>
          <p className={doctorsPageStyles.headerSubtitle}>
            Browse our experienced specialists and book an appointment online.
          </p>
        </div>

        {/* Search */}
        <div className={doctorsPageStyles.searchContainer}>
          <div className={doctorsPageStyles.searchWrapper}>
            <Search className={doctorsPageStyles.searchIcon} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by doctor name or specialization..."
              className={doctorsPageStyles.searchInput}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className={doctorsPageStyles.clearButton}
                aria-label="Clear search"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className={doctorsPageStyles.errorContainer}>
            <div className={doctorsPageStyles.errorText}>{error}</div>
            <button
              type="button"
              onClick={retry}
              className={doctorsPageStyles.retryButton}
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading skeleton / Grid */}
        {loading ? (
          <div className={doctorsPageStyles.skeletonGrid}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={doctorsPageStyles.skeletonCard}>
                <div className={doctorsPageStyles.skeletonImage} />
                <div className={doctorsPageStyles.skeletonName} />
                <div className={doctorsPageStyles.skeletonSpecialization} />
                <div className={doctorsPageStyles.skeletonButton} />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className={doctorsPageStyles.doctorsGrid}>
              {displayedDoctors.length === 0 ? (
                <div className={doctorsPageStyles.noResults}>
                  {searchTerm
                    ? `No doctors matched "${searchTerm}".`
                    : "No doctors found."}
                </div>
              ) : (
                displayedDoctors.map((doctor) => (
                  <div
                    key={doctor.id}
                    className={`${doctorsPageStyles.doctorCard} group ${
                      !doctor.available
                        ? doctorsPageStyles.doctorCardUnavailable
                        : ""
                    }`}
                  >
                    {doctor.available ? (
                      <Link
                        to={`/doctors/${doctor.id}`}
                        state={{ doctor: doctor.raw || doctor }}
                        className={doctorsPageStyles.focusRing}
                      >
                        <div className={doctorsPageStyles.imageContainer}>
                          <img
                            src={doctor.image || "/placeholder-doctor.jpg"}
                            alt={doctor.name}
                            loading="lazy"
                            className={doctorsPageStyles.doctorImage}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = "/placeholder-doctor.jpg";
                            }}
                          />
                        </div>
                      </Link>
                    ) : (
                      <div
                        className={`${doctorsPageStyles.imageContainer} ${doctorsPageStyles.imageContainerUnavailable}`}
                      >
                        <img
                          src={doctor.image || "/placeholder-doctor.jpg"}
                          alt={doctor.name}
                          loading="lazy"
                          className={`${doctorsPageStyles.doctorImage} ${doctorsPageStyles.doctorImageUnavailable}`}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "/placeholder-doctor.jpg";
                          }}
                        />
                      </div>
                    )}

                    <h3 className={doctorsPageStyles.doctorName}>
                      {doctor.name}
                    </h3>
                    <p className={doctorsPageStyles.doctorSpecialization}>
                      {doctor.specialization || "General Medicine"}
                    </p>

                    <div className={doctorsPageStyles.experienceBadge}>
                      <Medal className={doctorsPageStyles.experienceIcon} />
                      <span>
                        {doctor.experience} yrs &middot; ₹{doctor.fee}
                      </span>
                    </div>

                    {doctor.available ? (
                      <Link
                        to={`/doctors/${doctor.id}`}
                        state={{ doctor: doctor.raw || doctor }}
                        className={doctorsPageStyles.bookButton}
                      >
                        <ChevronsRight
                          className={doctorsPageStyles.bookButtonIcon}
                        />
                        Book Appointment
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className={doctorsPageStyles.notAvailableButton}
                      >
                        <MousePointer2Off
                          className={doctorsPageStyles.notAvailableIcon}
                        />
                        Not Available
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {filteredDoctors.length > 8 && (
              <div className={doctorsPageStyles.showMoreContainer}>
                <button
                  type="button"
                  onClick={() => setShowAll((s) => !s)}
                  className={doctorsPageStyles.showMoreButton}
                >
                  <span>
                    {showAll
                      ? "Show Less"
                      : `Show More (${filteredDoctors.length - 8} more)`}
                  </span>
                  <ChevronsRight className={doctorsPageStyles.showMoreIcon} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Animations */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(40px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in { animation: fade-in 0.9s ease-out; }
        .animate-fade-in-up { animation: fade-in-up 0.9s ease-out both; }
        .animate-slide-up { animation: slide-up 0.8s ease-out; }

        @media (max-width: 420px) {
          .max-w-7xl { padding-left: 10px; padding-right: 10px; }
        }

        @media (prefers-reduced-motion: reduce) {
          * { animation: none !important; transition: none !important; }
        }
      `}</style>
    </div>
  );
};

export default DoctorsPage;
