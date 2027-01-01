import C3 from "../assets/C3.png";
import C1 from "../assets/C1.png";
import C2 from "../assets/C2.png";
import C4 from "../assets/C4.svg";
import C5 from "../assets/C5.png";
import C6 from "../assets/C6.png";
import C7 from "../assets/C7.svg";
import { certificationStyles } from "../assets/dummyStyles";

const certifications = [
  { id: 1, name: "Medical Commission", image: C1, type: "international" },
  { id: 2, name: "Government Approved", image: C2, type: "government" },
  { id: 3, name: "NABH Accredited", image: C3, alt: "NABH Accreditation", type: "healthcare" },
  { id: 4, name: "Medical Council", image: C4, type: "government" },
  { id: 5, name: "Quality Healthcare", image: C5, alt: "Quality Healthcare", type: "healthcare" },
  { id: 6, name: "Paramedical Council", image: C6, alt: "Patient Safety", type: "healthcare" },
  { id: 7, name: "Ministry of Health", image: C7, alt: "Ministry of Health", type: "government" },
];

const duplicatedCertifications = [
  ...certifications,
  ...certifications,
  ...certifications,
];

const Certification = () => {
  return (
    <section className={certificationStyles.container}>
      <div className={certificationStyles.backgroundGrid}>
        <div className={certificationStyles.topLine} />
        <div className={certificationStyles.gridContainer}>
          <div className={certificationStyles.grid}>
            {Array.from({ length: 24 }).map((_, i) => (
              <div key={i} className={certificationStyles.gridCell} />
            ))}
          </div>
        </div>
      </div>

      <div className={certificationStyles.contentWrapper}>
        <div className={certificationStyles.headingContainer}>
          <div className={certificationStyles.headingInner}>
            <span className={certificationStyles.leftLine} />
            <h2 className={certificationStyles.title}>
              <span className={certificationStyles.titleText}>
                Certified Excellence
              </span>
            </h2>
            <span className={certificationStyles.rightLine} />
          </div>
          <p className={certificationStyles.subtitle}>
            Recognized and accredited by national and international healthcare
            authorities for clinical safety and quality standards.
          </p>
          <div className={certificationStyles.badgeContainer}>
            <span className={certificationStyles.badgeDot} />
            <span className={certificationStyles.badgeText}>
              ISO & NABH Compliant Healthcare Network
            </span>
          </div>
        </div>

        <div className={certificationStyles.logosContainer}>
          <div className={certificationStyles.logosInner}>
            <div className={certificationStyles.logosFlexContainer}>
              <div className={certificationStyles.logosMarquee}>
                {duplicatedCertifications.map((cert, index) => (
                  <div
                    key={`${cert.id}-${index}`}
                    className={certificationStyles.logoItem}
                  >
                    <img
                      src={cert.image}
                      alt={cert.alt || cert.name}
                      className={certificationStyles.logoImage}
                      loading="lazy"
                    />
                    <span className={certificationStyles.logoText}>
                      {cert.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{certificationStyles.animationStyles}</style>
    </section>
  );
};

export default Certification;
