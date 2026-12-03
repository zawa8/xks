"use client";

import { useState } from "react";
import { postJson, type Json } from "@/lib/client";
import type { Kind } from "@/lib/validate";

type Props = { kind: Kind; onVerified: (data: Json) => void | Promise<void> };

export default function OtpFlow({ kind, onVerified }: Props) {
  const [value, setValue] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"enter" | "code">("enter");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const send = async () => {
    setBusy(true);
    setMsg("");
    const r = await postJson("/api/auth/request-otp", { kind, value });
    setBusy(false);
    if (r.ok) setStep("code");
    else setMsg(r.data.error || "could not send code");
  };

  const verify = async () => {
    setBusy(true);
    setMsg("");
    const r = await postJson("/api/auth/verify-otp", { kind, value, code });
    if (r.ok) await onVerified(r.data);
    else setMsg(r.data.error || "could not verify");
    setBusy(false);
  };

  return (
    <div className="form">
      {step === "enter" ? (
        <>
          <input
            type={kind === "email" ? "email" : "tel"}
            inputMode={kind === "email" ? "email" : "tel"}
            autoComplete={kind === "email" ? "email" : "tel"}
            placeholder={kind === "email" ? "you@example.com" : "+91 98765 43210"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <button onClick={send} disabled={busy || !value.trim()}>send code</button>
        </>
      ) : (
        <>
          <p className="muted">code sent to {value}</p>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="6 digit code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
          <button onClick={verify} disabled={busy || code.length !== 6}>verify</button>
          <button className="secondary" onClick={() => { setStep("enter"); setCode(""); setMsg(""); }}>
            change {kind === "email" ? "email" : "number"}
          </button>
        </>
      )}
      {msg && <p className="error">{msg}</p>}
    </div>
  );
}
