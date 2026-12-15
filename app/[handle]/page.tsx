"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Feed from "@/components/Feed";
import { useApp } from "@/components/Providers";
import { postJson } from "@/lib/client";

type Profile = {
  handle: string;
  displayName: string;
  bio: string;
  createdAt: string;
  postCount: number;
  followerCount: number;
  followingCount: number;
  following: boolean;
};

export default function ProfilePage() {
  const params = useParams<{ handle: string }>();
  let raw = "";
  try {
    raw = decodeURIComponent(String(params.handle));
  } catch {}
  if (!raw.startsWith("@")) notFound(); // only /@handle urls

  const handle = raw.slice(1).toLowerCase();
  const { me } = useApp();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing" | "error">("loading");

  useEffect(() => {
    let live = true;
    setState("loading");
    fetch(`/api/users/${encodeURIComponent(handle)}`, { cache: "no-store" })
      .then(async (r) => {
        if (!live) return;
        if (r.status === 404) return setState("missing");
        if (!r.ok) return setState("error");
        const d = await r.json();
        setProfile(d.user);
        setState("ok");
      })
      .catch(() => live && setState("error"));
    return () => {
      live = false;
    };
  }, [handle]);

  if (state === "loading") return <section className="panel muted">loading...</section>;
  if (state === "missing")
    return (
      <section className="panel">
        <h1>@{handle}</h1>
        <p className="muted">this account does not exist</p>
        <Link href="/">home</Link>
      </section>
    );
  if (state === "error" || !profile)
    return <section className="panel error">could not load profile, try again later</section>;

  const mine = me?.handle === profile.handle;

  const toggleFollow = async () => {
    const r = await postJson(`/api/users/${encodeURIComponent(profile.handle)}/follow`, {}, profile.following ? "DELETE" : "POST");
    if (r.ok) setProfile({ ...profile, following: r.data.following, followerCount: r.data.followerCount });
  };

  return (
    <>
      <section className="panel profile">
        <h1>{profile.displayName || profile.handle}</h1>
        <div className="muted">@{profile.handle}</div>
        {profile.bio && <p className="bio">{profile.bio}</p>}
        <div className="muted">
          joined {new Date(profile.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })} ·{" "}
          {profile.postCount} {profile.postCount === 1 ? "post" : "posts"}
        </div>
        <div className="muted">
          {profile.followerCount} {profile.followerCount === 1 ? "follower" : "followers"} · {profile.followingCount} following
        </div>
        <p>
          {mine ? (
            <Link href="/settings">edit profile</Link>
          ) : me ? (
            <button className={profile.following ? "secondary" : ""} onClick={toggleFollow}>
              {profile.following ? "unfollow" : "follow"}
            </button>
          ) : (
            <Link href="/login">login to follow</Link>
          )}
        </p>
      </section>
      <Feed
        title="posts"
        handle={profile.handle}
        onPostsChanged={(d) => setProfile((p) => (p ? { ...p, postCount: Math.max(0, p.postCount + d) } : p))}
      />
    </>
  );
}
