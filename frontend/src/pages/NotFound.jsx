import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const NotFound = () => {
  return (
    <div className="min-h-screen font-serif bg-linear-to-br from-emerald-50 via-white to-green-50 flex items-center justify-center px-4">
      <div className="bg-white/80 backdrop-blur-md border border-emerald-100 rounded-3xl shadow-xl p-8 max-w-md w-full text-center">
        <div className="text-6xl font-extrabold text-emerald-600 mb-2">404</div>
        <h1 className="text-2xl font-bold text-emerald-900 mb-2">
          Page Not Found
        </h1>
        <p className="text-sm text-emerald-700/80 mb-6">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-linear-to-r from-emerald-500 to-green-600 text-white font-semibold shadow-md hover:shadow-lg transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
