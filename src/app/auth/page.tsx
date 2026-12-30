"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthSkeleton } from "@/components/shop/ShopSkeleton";
import { SelevenLogo } from "@/components/ui/SelevenLogo";

export default function AuthPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const firstInput = useRef<HTMLInputElement>(null);
  const secondInput = useRef<HTMLInputElement>(null);
  const code = first + second;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/shop/session", { cache: "no-store" })
      .then(r => r.json())
      .then(data => { if (active && data.authorized) router.replace("/shop"); })
      .catch(() => {})
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (code.length !== 6 || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/shop/session", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await response.json();
      if (response.status === 401) throw Error("Mã Không Chính Xác");
      if (!response.ok || !data.authorized) throw Error(data.message || "Mã xác thực không đúng.");
      router.replace("/shop");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể xác thực.");
      setFirst("");
      setSecond("");
      firstInput.current?.focus();
    } finally { setBusy(false); }
  }

  if (checking) return <AuthSkeleton />;
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <header className="fixed inset-x-0 top-0 flex h-16 items-center justify-center"><SelevenLogo /></header>
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-[#e6e1d8] bg-white p-8 shadow-sm">
        <h1 className="text-center text-xl font-bold text-[#163832]">Đăng Nhập Quản Trị</h1>
        <div className="mt-6 flex items-center gap-3">
          <input ref={firstInput} aria-label="Ba số đầu" autoComplete="one-time-code" inputMode="numeric"
            autoFocus maxLength={6} value={first} onChange={e => {
              const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
              setFirst(digits.slice(0, 3)); setError("");
              if (digits.length > 3) setSecond(digits.slice(3));
              if (digits.length >= 3) secondInput.current?.focus();
            }}
            className="min-w-0 flex-1 rounded-2xl border border-[#e6e1d8] bg-[#fdf7ee] p-3 text-center text-2xl font-bold tracking-[0.3em]" />
          <input ref={secondInput} aria-label="Ba số cuối" autoComplete="off" inputMode="numeric"
            maxLength={3} value={second} onChange={e => { setSecond(e.target.value.replace(/\D/g, "").slice(0, 3)); setError(""); }}
            onKeyDown={e => { if (e.key === "Backspace" && !second) firstInput.current?.focus(); }}
            className="min-w-0 flex-1 rounded-2xl border border-[#e6e1d8] bg-[#fdf7ee] p-3 text-center text-2xl font-bold tracking-[0.3em]" />
        </div>
        {error && <p role="alert" className="mt-3 text-center text-sm text-red-600">{error}</p>}
        <button disabled={code.length !== 6 || busy} className="mt-4 w-full rounded-full bg-[#163832] py-3 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? "Đang Xác Thực ..." : "Đăng Nhập"}
        </button>
      </form>
    </div>
  );
}
