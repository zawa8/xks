"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import FontPicker from "@/components/FontPicker";
import { useApp } from "@/components/Providers";
import { postJson } from "@/lib/client";

export default function SettingsPage() {
  const { me, loading, refresh, font, setFont } = useApp();
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [msg, setMsg] = useState("");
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

      <h2>login email</h2>
      <div className="row">
        <span>email</span>
        <span className="muted">{me.email ?? "-"}</span>
      </div>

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
