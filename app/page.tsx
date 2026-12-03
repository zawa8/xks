"use client";

import { useEffect, useState } from "react";
import FontPicker from "@/components/FontPicker";
import { DEFAULT_FONT, STORAGE_KEY, fontName, type FontChoice } from "@/lib/fonts";

type Post = { id: number; text: string; at: number };
const POSTS_KEY = "xks:posts";

export default function Home() {
  const [font, setFont] = useState<FontChoice>(DEFAULT_FONT);
  const [posts, setPosts] = useState<Post[]>([]);
  const [text, setText] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const f = localStorage.getItem(STORAGE_KEY);
      if (f) setFont({ ...DEFAULT_FONT, ...JSON.parse(f) });
      const p = localStorage.getItem(POSTS_KEY);
      if (p) setPosts(JSON.parse(p));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(font));
    } catch {}
  }, [font, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
    } catch {}
  }, [posts, ready]);

  const post = () => {
    const t = text.trim();
    if (!t) return;
    setPosts([{ id: Date.now(), text: t, at: Date.now() }, ...posts]);
    setText("");
  };

  return (
    <div className="shell" style={{ fontFamily: `"${fontName(font)}", system-ui, sans-serif` }}>
      <aside className="side">
        <div className="logo">xks</div>
        <nav>
          <a className="active">home</a>
        </nav>
        <FontPicker value={font} onChange={setFont} />
      </aside>

      <main className="feed">
        <header className="feed-head">home</header>
        <div className="composer">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="what is happening?"
            rows={3}
          />
          <button onClick={post} disabled={!text.trim()}>post</button>
        </div>
        {posts.length === 0 && <p className="empty">no posts yet</p>}
        {posts.map((p) => (
          <article key={p.id} className="post">
            <div className="post-meta">you · {new Date(p.at).toLocaleString()}</div>
            <p>{p.text}</p>
          </article>
        ))}
      </main>
    </div>
  );
}
