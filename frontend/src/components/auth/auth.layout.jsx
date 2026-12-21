import { Activity, ShieldCheck, Zap } from "lucide-react";

function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">

      {/* Left section */}
      <div className="hidden lg:flex flex-col justify-between bg-slate-950 p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-xl">
            <Activity size={25} />
          </div>
          <span className="text-2xl font-bold">EventFlow</span>
        </div>

        <div className="max-w-lg">
          <h1 className="text-5xl font-bold leading-tight">
            Manage events.
            <span className="text-indigo-400"> Deliver reliably.</span>
          </h1>

          <p className="mt-6 text-slate-400 text-lg">
            Monitor API events, manage webhooks and track
            deliveries from one powerful platform.
          </p>

          <div className="mt-10 space-y-5">
            <div className="flex items-center gap-3">
              <Zap className="text-indigo-400" />
              <span>Real-time event monitoring</span>
            </div>

            <div className="flex items-center gap-3">
              <ShieldCheck className="text-indigo-400" />
              <span>Reliable webhook delivery</span>
            </div>
          </div>
        </div>

        <p className="text-sm text-slate-500">
          © 2026 EventFlow. All rights reserved.
        </p>
      </div>

      {/* Right section */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <h1 className="text-2xl font-bold text-slate-900">
              EventFlow
            </h1>
          </div>

          <h2 className="text-3xl font-bold text-slate-900">
            {title}
          </h2>

          <p className="mt-2 text-slate-500">
            {subtitle}
          </p>

          <div className="mt-8">
            {children}
          </div>
        </div>
      </div>

    </div>
  );
}

export default AuthLayout;