import Navbar from "../components/Navbar";
import Banner from "../components/Banner";
import Certification from "../components/Certification";
import HomeDoctors from "../components/HomeDoctors";
import ServicePage from "../components/ServicePage";
import Testimonial from "../components/Testimonial";
import Footer from "../components/Footer";

const Home = () => {
  return (
    <div>
      <Navbar />
      <Banner />
      <Certification />
      <HomeDoctors previewCount={8} />
      <ServicePage previewCount={4} />
      <Testimonial />
      <Footer />
    </div>
  );
};

export default Home;
