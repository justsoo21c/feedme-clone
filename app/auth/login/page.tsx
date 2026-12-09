import { Suspense } from "react";

import { LoginForm } from "@/features/auth";

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-sm">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}
