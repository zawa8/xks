"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import OtpFlow from "@/components/OtpFlow";
import { useApp } from "@/components/Providers";
import type { Kind } from "@/lib/validate";

export default function LoginPage() {
  const [kind, setKind] = useState<Kind>("phone");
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
      <p className="muted">we send a one time code. new here? the same step creates your account.</p>
      <div className="tabs">
        <button className={kind === "phone" ? "tab on" : "tab"} onClick={() => setKind("phone")}>mobile</button>
        <button className={kind === "email" ? "tab on" : "tab"} onClick={() => setKind("email")}>email</button>
      </div>
      <OtpFlow
        key={kind}
        kind={kind}
        onVerified={async (d) => {
          await refresh();
          router.push(d.isNew ? "/settings" : "/");
        }}
      />
    </section>
  );
}
