import { Link } from "react-router-dom";
import {
  CalendarCheck,
  Clock,
  HeartPulse,
  PhoneCall,
  ShieldCheck,
  Star,
  Stethoscope,
  Users,
} from "lucide-react";
import BannerImg from "../assets/BannerImg.png";
import { bannerStyles } from "../assets/dummyStyles";

const features = [
  {
    icon: ShieldCheck,
    text: "Verified Specialists",
    border: bannerStyles.featureBorderGreen,
  },
  {
    icon: Clock,
    text: "24/7 Slot Booking",
    border: bannerStyles.featureBorderBlue,
  },
  {
    icon: HeartPulse,
    text: "Diagnostic Lab Care",
    border: bannerStyles.featureBorderEmerald,
  },
  {
    icon: Users,
    text: "10,000+ Happy Patients",
    border: bannerStyles.featureBorderPurple,
  },
];

const Banner = () => {
  return (
    <section className={bannerStyles.bannerContainer}>
      <div className={bannerStyles.mainContainer}>
        <div className={bannerStyles.borderOutline}>
          <div className={bannerStyles.outerAnimatedBand} />
          <div className={bannerStyles.innerWhiteBorder} />
        </div>

        <div className={bannerStyles.contentContainer}>
          <div className={bannerStyles.flexContainer}>
            {/* Left Content */}
            <div className={bannerStyles.leftContent}>
              <div className={bannerStyles.headerBadgeContainer}>
                <div className={bannerStyles.stethoscopeContainer}>
                  <div className={bannerStyles.stethoscopeInner}>
                    <Stethoscope className={bannerStyles.stethoscopeIcon} />
                  </div>
                </div>

                <div className={bannerStyles.titleContainer}>
                  <h1 className={bannerStyles.title}>
                    Medi<span className={bannerStyles.titleGradient}>Care</span>
                  </h1>
                  <div className={bannerStyles.starsContainer}>
                    <div className={bannerStyles.starsInner}>
                      {[...Array(5)].map((_, idx) => (
                        <Star key={idx} className={bannerStyles.starIcon} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <p className={bannerStyles.tagline}>
                Compassionate Care,{" "}
                <span className={bannerStyles.taglineHighlight}>
                  Trusted Doctors & Modern Diagnostics
                </span>
              </p>

              <div className={bannerStyles.featuresGrid}>
                {features.map((feat, idx) => (
                  <div
                    key={idx}
                    className={`${bannerStyles.featureItem} ${feat.border}`}
                  >
                    <feat.icon className={bannerStyles.featureIcon} />
                    <span className={bannerStyles.featureText}>{feat.text}</span>
                  </div>
                ))}
              </div>

              <div className={bannerStyles.ctaButtonsContainer}>
                <Link to="/doctors" className={bannerStyles.bookButton}>
                  <span className={bannerStyles.bookButtonOverlay} />
                  <span className={bannerStyles.bookButtonContent}>
                    <CalendarCheck className={bannerStyles.bookButtonIcon} />
                    Book Appointment
                  </span>
                </Link>

                <a href="tel:+918299431275" className={bannerStyles.emergencyButton}>
                  <span className={bannerStyles.emergencyButtonContent}>
                    <PhoneCall className={bannerStyles.emergencyButtonIcon} />
                    Emergency Call
                  </span>
                </a>
              </div>
            </div>

            {/* Right Image */}
            <div className={bannerStyles.rightImageSection}>
              <div className={bannerStyles.imageContainer}>
                <div className={bannerStyles.imageFrame}>
                  <img
                    src={BannerImg}
                    alt="Medicare medical specialists"
                    className={bannerStyles.image}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Banner;
