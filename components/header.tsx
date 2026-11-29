
"use client";

import Link from "next/link";
import {
  BookOpen,
  Plus,
  UserRound,
  LogOut,
  Compass,
  Library,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { supabase } from "@/lib/supabase";\nimport { useTheme } from "@/components/theme-provider";

export function Header() {
  const { user, displayName } = useAuth();\n  const { resolvedTheme, toggleTheme } = useTheme();
  const [isAdmin, setIsAdmin] = useState(false);
  const userId = user?.id;

  useEffect(() => {
    let cancelled = false;

    async function checkAdmin() {
      if (!userId || !supabase) {
        setIsAdmin(false);
        return;
      }

      const { data, error } = await supabase.rpc("is_app_admin");

      if (!cancelled) {
        setIsAdmin(!error && data === true);
      }
    }

    void checkAdmin();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function logout() {
    await supabase?.auth.signOut();
    window.location.href = "/";
  }

  return (
    <header className="site-header">
      <div className="container nav">
        <Link href="/" className="brand" aria-label="Notebook Scuola, homepage">
          <span className="brand-mark">
            <BookOpen size={19} strokeWidth={2.3} />
          </span>
          <span>
            notebook<span style={{ color: "var(--accent)" }}>scuola</span>
          </span>
        </Link>

        <nav className="nav-actions" aria-label="Navigazione principale">\n          <button\n            type="button"\n            className="button button-secondary theme-toggle"\n            onClick={toggleTheme}\n            aria-label={resolvedTheme === "dark" ? "Attiva il tema chiaro" : "Attiva il tema scuro"}\n            title={resolvedTheme === "dark" ? "Attiva il tema chiaro" : "Attiva il tema scuro"}\n            aria-pressed={resolvedTheme === "dark"}\n          >\n            {resolvedTheme === "dark" ? <Sun size={16} /> : <Moon size={16} />}\n          </button>
          <a className="nav-link" href="/#risultati">
            <Compass size={15} /> Esplora
          </a>

          {user ? (
            <>
              <a className="nav-link" href="/?view=miei#risultati">
                <Library size={15} /> I miei notebook
              </a>

              {isAdmin && (
                <Link
                  className="nav-link admin-nav-link"
                  href="/admin"
                  aria-label="Apri area amministratore"
                  title="Area amministratore"
                >
                  <ShieldCheck size={17} />
                  <span>Amministrazione</span>
                </Link>
              )}

              <Link
                className="nav-link profile-nav-link"
                href="/profilo"
                title="Impostazioni del profilo"
              >
                <UserRound size={15} />
                {displayName || "Il mio profilo"}
              </Link>

              <Link className="button button-primary" href="/carica">
                <Plus size={16} /> Condividi
              </Link>

              <button
                className="button button-secondary"
                onClick={logout}
                aria-label="Esci dall'account"
              >
                <LogOut size={15} /> Esci
              </button>
            </>
          ) : (
            <>
              <Link className="nav-link" href="/accedi">
                Accedi
              </Link>
              <Link className="button button-primary" href="/carica">
                <Plus size={16} /> Condividi notebook
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
