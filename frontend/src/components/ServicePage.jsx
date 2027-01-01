import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronsRight, MousePointer2Off } from "lucide-react";
import { serviceCardStyles, servicePageStyles } from "../assets/dummyStyles";
import { API_BASE } from "../utils/api";

const PlaceholderImg = "/placeholder-service.jpg";

const ServiceCard = ({ service }) => {
  const hasSrcSet =
    !!service.imageSrcSet ||
    (!!service.imageSmall && !!service.imageMedium && !!service.imageLarge);

  const src = service.imageUrl || service.image || service.imageSmall || "";
  const srcSet =
    service.imageSrcSet ||
    (service.imageSmall || service.image
      ? `${service.imageSmall || src} 480w, ${
          service.imageMedium || src
        } 768w, ${service.imageLarge || src} 1200w`
      : null);

  const name = service.name || "Service";
  const shortDescription = service.shortDescription || service.about || "";

  return (
    <div className={serviceCardStyles.card}>
      <div className={serviceCardStyles.imageContainer} aria-hidden="true">
        {hasSrcSet ? (
          <picture className={serviceCardStyles.picture}>
            {service.imageWebp && (
              <source srcSet={service.imageWebp} type="image/webp" />
            )}
            {service.imageSrcSet ? (
              <img
                src={src || PlaceholderImg}
                srcSet={service.imageSrcSet}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                alt={name}
                loading="lazy"
                decoding="async"
                className={serviceCardStyles.responsiveImage}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = PlaceholderImg;
                }}
              />
            ) : (
              <img
                src={src || PlaceholderImg}
                srcSet={srcSet || undefined}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                alt={name}
                loading="lazy"
                decoding="async"
                className={serviceCardStyles.responsiveImage}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = PlaceholderImg;
                }}
              />
            )}
          </picture>
        ) : (
          <img
            src={src || PlaceholderImg}
            alt={name}
            loading="lazy"
            decoding="async"
            className={serviceCardStyles.fallbackImage}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = PlaceholderImg;
            }}
          />
        )}
      </div>

      <div className={serviceCardStyles.content}>
        <h3 className={serviceCardStyles.serviceName}>{name}</h3>
        {shortDescription && (
          <p className="text-xs text-emerald-700/80 mt-1 line-clamp-2">
            {shortDescription}
          </p>
        )}

        <div className={serviceCardStyles.buttonContainer}>
          {service.available ? (
            <Link
              to={`/services/${service.id}`}
              state={{ service: service.raw || service }}
              className={serviceCardStyles.buttonAvailable}
              aria-label={`Book ${name}`}
            >
              <ChevronsRight className="w-5 h-5" aria-hidden="true" />
              Book Now
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className={serviceCardStyles.buttonUnavailable}
              aria-label={`${name} not available`}
            >
              <MousePointer2Off className="w-5 h-5" aria-hidden="true" />
              Not Available
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const ServicePage = ({ previewCount }) => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchServicesData = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/services`);
      const json = await res.json().catch(() => null);

      if (!res.ok) {
        const msg =
          (json && json.message) || `Failed to load services (${res.status})`;
        setError(msg);
        setServices([]);
        return;
      }

      const items = (json && (json.data || json)) || [];
      const normalized = (Array.isArray(items) ? items : []).map((s) => {
        const id = s._id || s.id;
        const image = s.imageUrl || s.image || s.imageSmall || "";
        const available =
          typeof s.available === "boolean"
            ? s.available
            : typeof s.availability === "string"
              ? s.availability.toLowerCase() === "available"
              : s.availability === "Available" || s.available === true;

        return {
          id,
          name: s.name || "Service",
          shortDescription: s.shortDescription || s.about || "",
          image,
          imageSmall: s.imageSmall || null,
          imageMedium: s.imageMedium || null,
          imageLarge: s.imageLarge || null,
          imageSrcSet: s.imageSrcSet || null,
          imageWebp: s.imageWebp || null,
          price: s.price ?? s.fee ?? 0,
          available,
          raw: s,
        };
      });

      setServices(normalized);
      setError("");
    } catch (err) {
      console.error("load services error:", err);
      setError("Network error while loading services.");
      setServices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadServices = async () => {
    setLoading(true);
    setError("");
    await fetchServicesData();
  };

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const res = await fetch(`${API_BASE}/api/services`);
        const json = await res.json().catch(() => null);
        if (!mounted) return;
        if (!res.ok) {
          setError(
            (json && json.message) || `Failed to load services (${res.status})`
          );
          setServices([]);
          return;
        }
        const items = (json && (json.data || json)) || [];
        const normalized = (Array.isArray(items) ? items : []).map((s) => {
          const id = s._id || s.id;
          const image = s.imageUrl || s.image || s.imageSmall || "";
          const available =
            typeof s.available === "boolean"
              ? s.available
              : typeof s.availability === "string"
                ? s.availability.toLowerCase() === "available"
                : s.availability === "Available" || s.available === true;
          return {
            id,
            name: s.name || "Service",
            shortDescription: s.shortDescription || s.about || "",
            image,
            imageSmall: s.imageSmall || null,
            imageMedium: s.imageMedium || null,
            imageLarge: s.imageLarge || null,
            imageSrcSet: s.imageSrcSet || null,
            imageWebp: s.imageWebp || null,
            price: s.price ?? s.fee ?? 0,
            available,
            raw: s,
          };
        });
        setServices(normalized);
        setError("");
      } catch (err) {
        if (!mounted) return;
        console.error("load services error:", err);
        setError("Network error while loading services.");
        setServices([]);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const shown =
    typeof previewCount === "number" ? services.slice(0, previewCount) : services;

  return (
    <section className={servicePageStyles.pageContainer}>
      <div className={servicePageStyles.maxWidthContainer}>
        <div className={servicePageStyles.header}>
          <h1 className={servicePageStyles.title}>Medical & Diagnostic Services</h1>
          <p className={servicePageStyles.subtitle}>
            Schedule lab tests, scans, and health checkups with instant slot
            confirmation.
          </p>
        </div>

        {error && (
          <div className={servicePageStyles.errorContainer}>
            <div className={servicePageStyles.errorText}>{error}</div>
            <button
              type="button"
              onClick={loadServices}
              className={servicePageStyles.retryButton}
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className={servicePageStyles.skeletonGrid}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={servicePageStyles.skeletonCard}>
                <div className={servicePageStyles.skeletonImage} />
                <div className={servicePageStyles.skeletonText1} />
                <div className={servicePageStyles.skeletonText2} />
                <div className={servicePageStyles.skeletonButton} />
              </div>
            ))}
          </div>
        ) : !error && shown.length === 0 ? (
          <div className={servicePageStyles.emptyState}>
            No services available right now.
          </div>
        ) : (
          <div className={servicePageStyles.servicesGrid}>
            {shown.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default ServicePage;
