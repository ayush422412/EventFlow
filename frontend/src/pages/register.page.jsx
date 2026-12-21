import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock } from "lucide-react";
import { toast } from "react-hot-toast";

import AuthLayout from "../components/auth/auth.layout";
import { useRegisterMutation } from "../features/auth/auth.api";

function Register() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [register, { isLoading }] = useRegisterMutation();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await register(formData).unwrap();

      toast.success("Account created successfully!");
      navigate("/login");
    } catch (error) {
      toast.error(
        error?.data?.message || "Registration failed. Please try again."
      );
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start managing your API events with EventFlow."
    >
      <form onSubmit={handleSubmit} className="space-y-5">

        <div>
          <label className="block mb-2 text-sm font-medium text-slate-700">
            Full name
          </label>

          <div className="relative">
            <User className="absolute left-3 top-3.5 text-slate-400" size={18} />

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Your name"
              required
              className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block mb-2 text-sm font-medium text-slate-700">
            Email address
          </label>

          <div className="relative">
            <Mail className="absolute left-3 top-3.5 text-slate-400" size={18} />

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
              className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block mb-2 text-sm font-medium text-slate-700">
            Password
          </label>

          <div className="relative">
            <Lock className="absolute left-3 top-3.5 text-slate-400" size={18} />

            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Create a password"
              minLength={8}
              required
              className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {isLoading ? "Creating account..." : "Create account"}
        </button>

      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-indigo-600">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

export default Register;