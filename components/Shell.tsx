"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import FontPicker from "@/components/FontPicker";
import { useApp } from "@/components/Providers";
import { fontName } from "@/lib/fonts";
import { postJson } from "@/lib/client";

export default function Shell({ children }: { children: React.ReactNode }) {
  const { me, loading, font, setFont, refresh } = useApp();
  const router = useRouter();
  const [fontOpen, setFontOpen] = useState(false);

  const logout = async () => {
    await postJson("/api/auth/logout", {});
    await refresh();
    router.push("/");
  };

  return (
    <div className="shell" style={{ fontFamily: `"${fontName(font)}", system-ui, sans-serif` }}>
      <aside className="side">
        <Link href="/" className="logo">xks</Link>
        <nav>
          <Link href="/">home</Link>
          {!loading && me && <Link href={`/@${me.handle}`}>profile</Link>}
          {!loading && me && <Link href="/settings">settings</Link>}
          {!loading && !me && <Link href="/login">login / register</Link>}
        </nav>
        {me && (
          <div className="me">
            <div>{me.displayName || me.handle}</div>
            <div className="muted">@{me.handle}</div>
            <button className="secondary" onClick={logout}>logout</button>
          </div>
        )}
        <FontPicker value={font} onChange={setFont} />
      </aside>

      <main className="feed">
        <div className="topbar">
          <Link href="/" className="logo">xks</Link>
          <button className="secondary" onClick={() => setFontOpen(!fontOpen)} aria-expanded={fontOpen}>font</button>
          {!loading && me && <Link href={`/@${me.handle}`}>@{me.handle}</Link>}
          {!loading && !me && <Link href="/login">login</Link>}
        </div>
        {fontOpen && (
          <div className="mobile-only panel">
            <FontPicker value={font} onChange={setFont} />
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
