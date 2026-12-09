import { Suspense } from "react";

import { SignUpForm } from "@/features/auth";

export default function SignUpPage() {
  return (
    <div className="mx-auto w-full max-w-sm">
      <Suspense>
        <SignUpForm />
      </Suspense>
    </div>
  );
}
