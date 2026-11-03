import Link from "next/link";

import { AuthForm } from "@/components/auth-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-50 px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center text-sm font-medium text-slate-600">
            ← Back to Nodi
          </Link>
        </div>
        <AuthForm mode="login" />
        <p className="mt-5 text-center text-sm text-slate-600">
          Need an account? <Link href="/signup" className="font-medium text-slate-900">Create one</Link>
        </p>
      </div>
    </main>
  );
}
