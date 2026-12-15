"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/Providers";
import { postJson } from "@/lib/client";
import { MAX_POST } from "@/lib/posts";

type Post = {
  id: string;
  body: string;
  createdAt: string;
  author: { handle: string; displayName: string };
  mine: boolean;
};

export default function Home() {
  const { me, loading } = useApp();
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);

  const load = useCallback(async (before?: string) => {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/posts" + (before ? `?before=${before}` : ""), { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "could not load posts");
      setPosts((old) => (before ? [...old, ...d.posts] : d.posts));
      setCursor(d.nextCursor);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not load posts");
    } finally {
      setBusy(false);
    }
  }, []);

  // load (and reload when login state changes, so "mine" flags are right)
  useEffect(() => {
    if (!loading) load();
  }, [loading, me?.id, load]);

  const post = async () => {
    setPosting(true);
    setError("");
    const r = await postJson("/api/posts", { text });
    setPosting(false);
    if (r.ok) {
      setPosts((old) => [r.data.post as Post, ...old]);
      setText("");
    } else setError(r.data.error || "could not post");
  };

  const remove = async (id: string) => {
    if (!window.confirm("delete this post?")) return;
    const r = await postJson(`/api/posts/${id}`, {}, "DELETE");
    if (r.ok) setPosts((old) => old.filter((p) => p.id !== id));
    else setError(r.data.error || "could not delete");
  };

  return (
    <>
      <header className="feed-head">
        home <button className="secondary small" onClick={() => load()} disabled={busy}>refresh</button>
      </header>

      {me ? (
        <div className="composer">
          <textarea
            value={text}
            maxLength={MAX_POST}
            onChange={(e) => setText(e.target.value)}
            placeholder="what is happening?"
            rows={3}
          />
          <div className="composer-row">
            <span className="muted">{text.length}/{MAX_POST}</span>
            <button onClick={post} disabled={posting || !text.trim()}>post</button>
          </div>
        </div>
      ) : (
        !loading && (
          <p className="empty">
            <Link href="/login">login / register</Link> to post
          </p>
        )
      )}

      {error && <p className="error panel">{error}</p>}
      {!busy && !error && posts.length === 0 && <p className="empty">no posts yet</p>}

      {posts.map((p) => (
        <article key={p.id} className="post">
          <div className="post-meta">
            <strong>{p.author.displayName || p.author.handle}</strong> @{p.author.handle} ·{" "}
            {new Date(p.createdAt).toLocaleString()}
            {p.mine && (
              <button className="secondary small" onClick={() => remove(p.id)}>delete</button>
            )}
          </div>
          <p>{p.body}</p>
        </article>
      ))}

      {cursor && (
        <div className="panel">
          <button className="secondary" onClick={() => load(cursor)} disabled={busy}>
            {busy ? "loading..." : "load more"}
          </button>
        </div>
      )}
    </>
  );
}
