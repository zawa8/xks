"use client";

import { useEffect, useState } from "react";
import Feed from "@/components/Feed";
import { useApp } from "@/components/Providers";

export default function Home() {
  const { me } = useApp();
  const [tab, setTab] = useState<"all" | "following">("all");

  useEffect(() => {
    if (!me) setTab("all");
  }, [me]);

  return (
    <>
      {me && (
        <div className="tabs hometabs">
          <button className={tab === "all" ? "tab on" : "tab"} onClick={() => setTab("all")}>all</button>
          <button className={tab === "following" ? "tab on" : "tab"} onClick={() => setTab("following")}>following</button>
        </div>
      )}
      <Feed key={tab} title="home" composer scope={tab === "following" ? "following" : undefined} />
    </>
  );
}
