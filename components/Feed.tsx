"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/components/Providers";
import { postJson } from "@/lib/client";
import { prepareImage, uploadImage, type Prepared } from "@/lib/image";
import { MAX_IMAGES, MAX_POST } from "@/lib/posts";

type PostImage = { id: string; width: number | null; height: number | null };
type Post = {
  id: string;
  body: string;
  createdAt: string;
  author: { handle: string; displayName: string };
  mine: boolean;
  images: PostImage[];
};

type Props = {
  title: string;
  handle?: string; // only posts of this user
  scope?: "following"; // only people i follow (and me)
  composer?: boolean;
  onPostsChanged?: (delta: number) => void;
};

const ratio = (i: PostImage) => (i.width && i.height ? Math.min(1.91, Math.max(0.75, i.width / i.height)) : 1.5);

export default function Feed({ title, handle, scope, composer, onPostsChanged }: Props) {
  const { me, loading } = useApp();
  const [posts, setPosts] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState<Prepared[]>([]);
  const [posting, setPosting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(
    async (before?: string) => {
      setBusy(true);
      setError("");
      try {
        const qs = new URLSearchParams();
        if (before) qs.set("before", before);
        if (handle) qs.set("handle", handle);
        if (scope) qs.set("feed", scope);
        const q = qs.toString();
        const r = await fetch("/api/posts" + (q ? `?${q}` : ""), { cache: "no-store" });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "could not load posts");
        setPosts((old) => (before ? [...old, ...d.posts] : d.posts));
        setCursor(d.nextCursor);
      } catch (e) {
        setError(e instanceof Error ? e.message : "could not load posts");
      } finally {
        setBusy(false);
      }
    },
    [handle, scope]
  );

  // load, and reload when login state or profile changes (so "mine" flags are right)
  useEffect(() => {
    if (!loading) load();
  }, [loading, me?.id, load]);

  const addPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError("");
    const room = MAX_IMAGES - photos.length;
    const picked = Array.from(files).slice(0, Math.max(0, room));
    if (files.length > room) setError(`max ${MAX_IMAGES} photos`);
    for (const f of picked) {
      try {
        const p = await prepareImage(f);
        setPhotos((old) => (old.length < MAX_IMAGES ? [...old, p] : old));
      } catch (e) {
        setError(e instanceof Error ? e.message : "could not add photo");
      }
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const removePhoto = (i: number) => {
    setPhotos((old) => {
      URL.revokeObjectURL(old[i].url);
      return old.filter((_, j) => j !== i);
    });
  };

  const post = async () => {
    setPosting(true);
    setError("");
    try {
      const imageIds: string[] = [];
      for (const p of photos) imageIds.push(await uploadImage(p));
      const r = await postJson("/api/posts", { text, imageIds });
      if (!r.ok) throw new Error(r.data.error || "could not post");
      setPosts((old) => [r.data.post as Post, ...old]);
      photos.forEach((p) => URL.revokeObjectURL(p.url));
      setPhotos([]);
      setText("");
      onPostsChanged?.(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "could not post");
    } finally {
      setPosting(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm("delete this post?")) return;
    const r = await postJson(`/api/posts/${id}`, {}, "DELETE");
    if (r.ok) {
      setPosts((old) => old.filter((p) => p.id !== id));
      onPostsChanged?.(-1);
    } else setError(r.data.error || "could not delete");
  };

  return (
    <>
      <header className="feed-head">
        {title}{" "}
        <button className="secondary small" onClick={() => load()} disabled={busy}>refresh</button>
      </header>

      {composer &&
        (me ? (
          <div className="composer">
            <textarea
              value={text}
              maxLength={MAX_POST}
              onChange={(e) => setText(e.target.value)}
              placeholder="what is happening?"
              rows={3}
            />
            {photos.length > 0 && (
              <div className="previews">
                {photos.map((p, i) => (
                  <div key={p.url} className="preview">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.url} alt="selected photo" />
                    <button type="button" className="x" onClick={() => removePhoto(i)} aria-label="remove photo">×</button>
                  </div>
                ))}
              </div>
            )}
            <div className="composer-row">
              <span className="muted">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  multiple
                  hidden
                  onChange={(e) => addPhotos(e.target.files)}
                />
                <button
                  type="button"
                  className="secondary small"
                  onClick={() => fileRef.current?.click()}
                  disabled={posting || photos.length >= MAX_IMAGES}
                >
                  photo
                </button>{" "}
                {text.length}/{MAX_POST}
              </span>
              <button onClick={post} disabled={posting || (!text.trim() && photos.length === 0)}>
                {posting ? "posting..." : "post"}
              </button>
            </div>
          </div>
        ) : (
          !loading && (
            <p className="empty">
              <Link href="/login">login / register</Link> to post
            </p>
          )
        ))}

      {error && <p className="error panel">{error}</p>}
      {!busy && !error && posts.length === 0 && (
        <p className="empty">{scope === "following" ? "no posts yet - follow people to see their posts here" : "no posts yet"}</p>
      )}

      {posts.map((p) => (
        <article key={p.id} className="post">
          <div className="post-meta">
            <Link href={`/@${p.author.handle}`} className="author">
              <strong>{p.author.displayName || p.author.handle}</strong> @{p.author.handle}
            </Link>{" "}
            · {new Date(p.createdAt).toLocaleString()}
            {p.mine && <button className="secondary small" onClick={() => remove(p.id)}>delete</button>}
          </div>
          {p.body && <p>{p.body}</p>}
          {p.images.length > 0 && (
            <div className={`gallery g${p.images.length}`}>
              {p.images.map((im) => (
                <a key={im.id} href={`/api/images/${im.id}`} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/images/${im.id}`}
                    alt={`photo by @${p.author.handle}`}
                    loading="lazy"
                    style={p.images.length === 1 ? { aspectRatio: String(ratio(im)) } : undefined}
                  />
                </a>
              ))}
            </div>
          )}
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
