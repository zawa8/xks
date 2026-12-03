"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import FontPicker from "@/components/FontPicker";
import { useApp } from "@/components/Providers";
import { fontName } from "@/lib/fonts";
import { postJson } from "@/lib/client";

export default function Shell({ children }: { children: React.ReactNode }) {
  const { me, loading, font, setFont, refresh } = useApp();
  const router = useRouter();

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
          {!loading && me && <Link href="/settings">@{me.handle}</Link>}
          {!loading && !me && <Link href="/login">login</Link>}
        </div>
        {children}
      </main>
    </div>
  );
}
