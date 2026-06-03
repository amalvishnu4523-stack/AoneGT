import { useState } from "react";
import { useNavigation } from "react-router-dom";
function Login() {
   const navigation = useNavigation();
  const [step, setStep] = useState(1);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    otp: ["", "", "", "", "", ""],
  });



  const handleOtpChange = (value, index) => {
    if (!/^\d?$/.test(value)) return;

    const newOtp = [...formData.otp];
    newOtp[index] = value;

    setFormData({
      ...formData,
      otp: newOtp,
    });

    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`).focus();
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();

    // Validate email/password here
    // Call API

    setStep(2);
  };

  const handleVerifyOtp = (e) => {
    e.preventDefault();

    const otp = formData.otp.join("");

    console.log("OTP:", otp);

    // Verify OTP API

    alert("Login Successful");

    navigation("/");

  
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 w-full">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8">
          
          {/* Logo */}
          {/* <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-blue-900 rounded-2xl flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-3xl">
            
              </span>
            </div>
          </div> */}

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

              <form onSubmit={handleLogin}>
                {/* Email */}
                <div className="mb-5">
                  <label className="block text-sm font-medium mb-2">
                    Email Address
                  </label>

                  <input
                    type="email"
                    required
                    placeholder="admin@aonegt.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        email: e.target.value,
                      })
                    }
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 focus:ring-4 focus:ring-blue-100 focus:border-blue-600 outline-none"
                  />
                </div>

                {/* Password */}
                <div className="mb-6">
                  <label className="block text-sm font-medium mb-2">
                    Password
                  </label>

                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        password: e.target.value,
                      })
                    }
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 focus:ring-4 focus:ring-blue-100 focus:border-blue-600 outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-xl bg-blue-900 text-white font-semibold hover:bg-blue-800 transition"
                >
                  Continue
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
                        handleOtpChange(e.target.value, index)
                      }
                      className="w-12 h-12 border border-slate-300 rounded-xl text-center text-xl font-bold focus:ring-4 focus:ring-blue-100 focus:border-blue-600 outline-none"
                    />
                  ))}
                </div>

                <button
                  type="submit"
                  className="w-full h-12 rounded-xl bg-blue-900 text-white font-semibold hover:bg-blue-800 transition"
                >
                  Verify & Login
                </button>

                <button
                  type="button"
                  className="w-full mt-4 text-blue-900 font-medium"
                >
                  Resend OTP
                </button>

                <button
                  type="button"
                  onClick={() => setStep(1)}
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