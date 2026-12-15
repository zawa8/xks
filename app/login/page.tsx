"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import OtpFlow from "@/components/OtpFlow";
import { useApp } from "@/components/Providers";

export default function LoginPage() {
  const { me, loading, refresh } = useApp();
  const router = useRouter();

  if (!loading && me) {
    return (
      <section className="panel">
        <p>you are logged in as @{me.handle}</p>
        <Link href="/settings">settings</Link>
      </section>
    );
  }

  return (
    <section className="panel">
      <h1>login / register</h1>
      <p className="muted">we send a one time code to your email. new here? the same step creates your account.</p>
      <OtpFlow
        onVerified={async (d) => {
          await refresh();
          router.push(d.isNew ? "/settings" : "/");
        }}
      />
    </section>
  );
}
