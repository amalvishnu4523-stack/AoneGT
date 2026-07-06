import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login, fetchMe } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";


function Login() {
  const navigate = useNavigate();
  const { login: loginContext } = useAuth();

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    try {
      setLoading(true);

      const response = await login({
        email: formData.email,
        password: formData.password,
      });

      console.log("Login Response:", response);

      // --- TEMPORARY BYPASS: SAVE TOKENS & REDIRECT IMMEDIATELY ---
      // If your backend login endpoint doesn't return tokens yet, 
      // replace response.tokens... with placeholder strings like "dummy-token"
      if (response?.tokens) {
        localStorage.setItem("accessToken", response.tokens.access);
        localStorage.setItem("refreshToken", response.tokens.refresh);
      } else {
        // Fallback placeholder tokens if backend expects OTP step for actual tokens
        localStorage.setItem("accessToken", "temp_bypass_access_token");
        localStorage.setItem("refreshToken", "temp_bypass_refresh_token");
      }

      let user = response?.user;
      if (!user) {
        // Fetch user profile from backend after saving tokens
        user = await fetchMe();
      }

      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
        loginContext(user);
      }

      // Redirect directly to dashboard
      navigate("/", { replace: true });

    } catch (error) {
      console.error(error);
      const data = error?.response?.data;
      const detail = data?.detail;
      const errorMessage = Array.isArray(detail)
        ? detail[0]
        : (typeof detail === "string" ? detail : (data?.message || "Login failed"));
      setErrorMsg(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 w-full">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8">

          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-slate-900">
              Welcome Back
            </h2>

            <p className="text-slate-500 mt-2">
              Sign in to access your dashboard
            </p>
          </div>

          {errorMsg && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <svg className="w-5 h-5 flex-shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="mb-5">
              <label className="block text-sm font-medium mb-2">
                Email Address
              </label>

              <input
                type="email"
                required
                placeholder="admin@aonegt.com"
                value={formData.email}
                onChange={(e) => {
                  setErrorMsg("");
                  setFormData({
                    ...formData,
                    email: e.target.value,
                  });
                }}
                className="w-full h-12 px-4 rounded-xl border border-slate-300 focus:ring-4 focus:ring-blue-100 focus:border-blue-600 outline-none"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium mb-2">
                Password
              </label>

              <input
                type="password"
                required
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => {
                  setErrorMsg("");
                  setFormData({
                    ...formData,
                    password: e.target.value,
                  });
                }}
                className="w-full h-12 px-4 rounded-xl border border-slate-300 focus:ring-4 focus:ring-blue-100 focus:border-blue-600 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-blue-900 text-white font-semibold hover:bg-blue-800 transition disabled:opacity-50"
            >
              {loading ? "Please wait..." : "Continue"}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-slate-500">
            Protected by enterprise-grade security
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;