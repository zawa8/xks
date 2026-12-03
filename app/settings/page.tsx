"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import FontPicker from "@/components/FontPicker";
import OtpFlow from "@/components/OtpFlow";
import { useApp } from "@/components/Providers";
import { postJson } from "@/lib/client";
import type { Kind } from "@/lib/validate";

export default function SettingsPage() {
  const { me, loading, refresh, font, setFont } = useApp();
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [msg, setMsg] = useState("");
  const [adding, setAdding] = useState<Kind | null>(null);
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    if (me) {
      setDisplayName(me.displayName);
      setHandle(me.handle);
      setBio(me.bio);
    }
  }, [me]);

  if (loading) return <section className="panel muted">loading...</section>;
  if (!me)
    return (
      <section className="panel">
        <p>please <Link href="/login">login</Link> first</p>
      </section>
    );

  const save = async () => {
    setMsg("");
    const r = await postJson("/api/me", { displayName, handle, bio }, "PATCH");
    if (r.ok) {
      await refresh();
      setMsg("saved");
    } else setMsg(r.data.error || "could not save");
  };

  const del = async () => {
    const r = await postJson("/api/me", { confirm }, "DELETE");
    if (r.ok) {
      await refresh();
      router.push("/");
    } else setMsg(r.data.error || "could not delete");
  };

  const idRow = (kind: Kind, label: string, val: string | null) => (
    <div className="row">
      <span>{label}</span>
      <span className="muted">{val ?? "not added"}</span>
      {!val && <button className="secondary" onClick={() => setAdding(kind)}>add</button>}
    </div>
  );

  return (
    <section className="panel">
      <h1>settings</h1>

      <h2>profile</h2>
      {/^user\d{8}$/.test(me.handle) && <p className="muted">pick your own handle below</p>}
      <div className="form">
        <label>name<input value={displayName} maxLength={50} onChange={(e) => setDisplayName(e.target.value)} /></label>
        <label>handle<input value={handle} maxLength={15} onChange={(e) => setHandle(e.target.value.toLowerCase())} /></label>
        <label>bio<textarea value={bio} maxLength={160} rows={3} onChange={(e) => setBio(e.target.value)} /></label>
        <button onClick={save}>save</button>
        {msg && <p className={msg === "saved" ? "muted" : "error"}>{msg}</p>}
      </div>

      <h2>login methods</h2>
      {idRow("phone", "mobile", me.phone)}
      {idRow("email", "email", me.email)}
      {adding && (
        <OtpFlow
          key={adding}
          kind={adding}
          onVerified={async () => {
            await refresh();
            setAdding(null);
          }}
        />
      )}

      <h2>font</h2>
      <div className="mobile-only"><FontPicker value={font} onChange={setFont} /></div>
      <p className="muted desktop-only">use the font picker in the side bar</p>

      <h2>account</h2>
      <div className="form">
        <label>type your handle (@{me.handle}) to delete the account
          <input value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <button className="danger" onClick={del} disabled={confirm !== me.handle}>delete account</button>
      </div>
    </section>
  );
}
