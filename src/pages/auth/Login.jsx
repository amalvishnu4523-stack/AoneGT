import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login, verifyOtp } from "../../services/authService";

function Login() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    otp: ["", "", "", "", "", ""],
  });

  const handleOtpChange = (value, index) => {
    if (!/^\d?$/.test(value)) return;

    const newOtp = [...formData.otp];
    newOtp[index] = value;

    setErrorMsg("");
    setFormData({
      ...formData,
      otp: newOtp,
    });

    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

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

      setStep(2);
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

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    try {
      setLoading(true);

      const otp = formData.otp.join("");

      const response = await verifyOtp({
        email: formData.email,
        otp,
      });

      console.log("OTP Response:", response);

      localStorage.setItem(
        "accessToken",
        response.tokens.access
      );

      localStorage.setItem(
        "refreshToken",
        response.tokens.refresh
      );

      navigate("/", { replace: true });
    } catch (error) {
      console.error(error);
      const data = error?.response?.data;
      const detail = data?.detail;
      const errorMessage = Array.isArray(detail)
        ? detail[0]
        : (typeof detail === "string" ? detail : (data?.message || "OTP verification failed"));
      setErrorMsg(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 w-full">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8">

          {step === 1 ? (
            <>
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
                  {loading
                    ? "Please wait..."
                    : "Continue"}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-slate-900">
                  Verify OTP
                </h2>

                <p className="text-slate-500 mt-2">
                  Enter the 6-digit code sent to
                </p>

                <p className="font-semibold text-blue-900">
                  {formData.email}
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

              <form onSubmit={handleVerifyOtp}>
                <div className="flex justify-center gap-2 mb-6">
                  {formData.otp.map((digit, index) => (
                    <input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) =>
                        handleOtpChange(
                          e.target.value,
                          index
                        )
                      }
                      className="w-12 h-12 border border-slate-300 rounded-xl text-center text-xl font-bold focus:ring-4 focus:ring-blue-100 focus:border-blue-600 outline-none"
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-blue-900 text-white font-semibold hover:bg-blue-800 transition disabled:opacity-50"
                >
                  {loading
                    ? "Verifying..."
                    : "Verify & Login"}
                </button>

                <button
                  type="button"
                  className="w-full mt-4 text-blue-900 font-medium"
                >
                  Resend OTP
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg("");
                    setStep(1);
                  }}
                  className="w-full mt-2 text-slate-500"
                >
                  Back to Login
                </button>
              </form>
            </>
          )}

          <div className="mt-8 text-center text-sm text-slate-500">
            Protected by enterprise-grade security
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;