"use client";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getDb } from "@/lib/supabase";
import AuthScreen from "./AuthScreen";
import Editor from "./Editor";

export default function Studio() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [configError, setConfigError] = useState("");

  useEffect(() => {
    let db;
    try {
      db = getDb();
    } catch (error) {
      setConfigError(error instanceof Error ? error.message : "Supabase is not configured.");
      setReady(true);
      return;
    }
    let active = true;
    db.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setUser(data.session?.user ?? null);
        setReady(true);
      })
      .catch(() => {
        if (active) setReady(true);
      });
    const { data } = db.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setReady(true);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  if (!ready) {
    return (
      <div className="s-splash" role="status">
        <div className="s-splash-mark">LG</div>
        <p>Opening the studio…</p>
      </div>
    );
  }
  if (configError) {
    return (
      <div className="s-splash" role="alert">
        <div className="s-splash-mark">LG</div>
        <h1>The studio isn’t configured yet</h1>
        <p>{configError}</p>
      </div>
    );
  }
  if (!user) return <AuthScreen />;
  return <Editor key={user.id} user={user} />;
}
