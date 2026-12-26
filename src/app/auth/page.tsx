"use client";

import { ActionSkeleton, AuthSkeleton } from "@/components/shop/ShopSkeleton";
import { StoreImage } from "@/components/ui/StoreImage";
import {
  useState,
  FormEvent,
  useEffect,
  useRef,
  KeyboardEvent,
  ClipboardEvent,
} from "react";
import { useRouter } from "next/navigation";

import Link from "next/link";
import { SelevenLogo } from "@/components/ui/SelevenLogo";

export default function AuthPage() {
  const [checking, setChecking] = useState(true);
  const [captcha, setCaptcha] = useState("");
  const [image, setImage] = useState<{ id: string; image: string } | null>(
    null,
  );
  const [loadingImage, setLoadingImage] = useState(false);
  async function refreshImage() {
    setLoadingImage(true);
    setCaptcha("");
    try {
      const r = await fetch("/api/shop/session/otp", { cache: "no-store" });
      const data = await r.json();
      if (!r.ok || !data.image || !data.id) throw Error();
      setImage(data);
      setSendMessage((previous) =>
        previous.startsWith("Không tải được ảnh") ? "" : previous,
      );
    } catch {
      setSendMessage("Không tải được ảnh xác nhận. Hãy thử lại.");
    } finally {
      setLoadingImage(false);
    }
  }
  const router = useRouter();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [sendMessage, setSendMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [retryUntil, setRetryUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const initialized = useRef(false);
  const code = digits.join("");

  const sendCode = async (resend = false) => {
    setSending(true);
    setError("");
    setSendMessage("");
    try {
      const res = await fetch("/api/shop/session/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resend, captchaId: image?.id, captcha }),
        cache: "no-store",
      });
      const data = await res.json();
      if (data.authorized) {
        router.replace("/shop");
        return;
      }
      if (data.captchaRequired && data.challenge?.image && data.challenge.id) {
        setImage(data.challenge);
      }
      if (data.retryAfter) {
        const start = Date.now();
        setNow(start);
        setRetryUntil(start + data.retryAfter * 1000);
      }
      if (!res.ok) throw new Error(data.message || "Không thể gửi mã.");
      setImage(null);
      setSent(true);
      setDigits(Array(6).fill(""));
      inputRefs.current[0]?.focus();
    } catch (e) {
      setSendMessage(e instanceof Error ? e.message : "Không thể gửi mã.");
    } finally {
      setSending(false);
      setCaptcha("");
    }
  };
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    fetch("/api/shop/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (data.authorized) router.replace("/shop");
        else if (data.expiresAt > Date.now()) {
          setSent(true);
          setNow(Date.now());
          setRetryUntil(data.expiresAt - 240_000);
        }
      })
      .catch(() =>
        setSendMessage("Không thể kiểm tra phiên đăng nhập. Hãy gửi lại mã."),
      )
      .finally(() => setChecking(false));
  }, [router]);
  useEffect(() => {
    if (retryUntil <= Date.now()) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= retryUntil) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [retryUntil]);
  const retrySeconds = Math.max(0, Math.ceil((retryUntil - now) / 1000));

  const handleChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    const next = [...digits];
    next[index] = clean[clean.length - 1];
    setDigits(next);
    if (error) setError("");

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = "";
        setDigits(next);
        if (error) setError("");
        if (index > 0) {
          inputRefs.current[index - 1]?.focus();
        }
      } else if (index > 0) {
        next[index - 1] = "";
        setDigits(next);
        if (error) setError("");
        inputRefs.current[index - 1]?.focus();
      }
      return;
    }

    if (
      e.key.length === 1 &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !/^\d$/.test(e.key)
    ) {
      e.preventDefault();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    const next = Array(6).fill("");
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    if (error) setError("");
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setError("");
    try {
      const res = await fetch("/api/shop/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.message || "Mã đăng nhập không chính xác.");
      sessionStorage.removeItem("shop_auth");
      router.replace("/shop");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể xác thực.");
      setDigits(Array(6).fill(""));
      inputRefs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  };

  if (checking) return <AuthSkeleton />;
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <header className="fixed inset-x-0 top-0 flex h-16 items-center justify-center">
        <SelevenLogo />
      </header>
      <div className="w-full max-w-sm rounded-3xl border border-[#e6e1d8] bg-white p-8 shadow-sm">
        <h1 className="text-center text-xl font-bold text-[#163832]">
          Xác Thực Truy Cập
        </h1>

        <p className="mt-3 text-center text-sm" role="status">
          {sendMessage ||
            (sending ? (
              <span className="mx-auto block h-5 w-2/3 rounded-full bg-[#f0efec] motion-safe:animate-pulse" />
            ) : sent ? (
              "Mã đăng nhập đã gửi tới Gmail của bạn."
            ) : (
              ""
            ))}
        </p>
        <form hidden={!sent} onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="mx-auto grid max-w-[320px] grid-cols-6 gap-2">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="password"
                inputMode="numeric"
                maxLength={1}
                autoFocus={index === 0}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                aria-label={`Số thứ ${index + 1}`}
                className="aspect-square w-full rounded-2xl border border-[#e6e1d8] bg-[#fdf7ee] text-center text-2xl font-bold text-[#163832] outline-none transition-colors focus:border-[#163832]"
              />
            ))}
          </div>

          {error && (
            <p className="text-center text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={code.length !== 6 || verifying || !sent}
            className="w-full rounded-full bg-[#163832] py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#1e4d45] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {verifying ? <ActionSkeleton label="Đang xác thực" /> : "Xác Nhận"}
          </button>
        </form>
        {(image || loadingImage) && (!sent || !retrySeconds) && (
          <div className="mt-5">
            <label htmlFor="captcha" className="text-sm font-medium">
              Nhập 5 số trong ảnh để nhận OTP
            </label>
            <div className="my-2 flex items-center gap-2">
              {loadingImage ? (
                <span
                  role="status"
                  aria-label="Đang tải ảnh"
                  className="h-16 w-[200px] rounded-xl bg-[#f0efec] motion-safe:animate-pulse"
                />
              ) : (
                image && (
                  <StoreImage
                    alt="Ảnh xác nhận gồm 5 số"
                    width={200}
                    height={64}
                    className="min-w-0 rounded-xl"
                    src={image.image}
                  />
                )
              )}
              <button
                type="button"
                disabled={loadingImage || sending}
                className="shrink-0 text-sm underline"
                onClick={() => void refreshImage()}
              >
                Đổi ảnh
              </button>
            </div>
            <input
              id="captcha"
              autoComplete="off"
              inputMode="numeric"
              maxLength={5}
              disabled={!image || sending || loadingImage}
              value={captcha}
              onChange={(e) => setCaptcha(e.target.value.replace(/\D/g, ""))}
              className="w-full rounded-xl border border-[#e6e1d8] p-3 text-center tracking-widest"
              placeholder="Mã trong ảnh"
            />
          </div>
        )}
        <button
          type="button"
          disabled={
            sending ||
            verifying ||
            retrySeconds > 0 ||
            loadingImage ||
            (!!image && captcha.length !== 5)
          }
          onClick={() => void sendCode(true)}
          className="mt-4 w-full rounded-full bg-[#163832] py-3 text-center text-sm font-semibold text-white disabled:opacity-50"
        >
          {sending ? (
            <ActionSkeleton label="Đang gửi mã" />
          ) : retrySeconds > 0 ? (
            `Gửi Lại Mã Sau ${retrySeconds}s`
          ) : sent ? (
            "Gửi Lại Mã"
          ) : (
            "Gửi Mã Đăng Nhập"
          )}
        </button>
      </div>
      <footer className="fixed inset-x-0 bottom-0 flex h-16 items-center justify-center">
        <Link
          href="/"
          aria-label="Trở Lại Shop"
          className="inline-flex items-center gap-2 rounded-full bg-[#f0efec] px-4 py-2.5 text-sm font-semibold text-[#163832] transition-colors hover:bg-[#e5e3de]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4.5 w-4.5"
          >
            <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
            <path d="M4.2 5.8A2 2 0 0 1 6.1 4h11.8a2 2 0 0 1 1.9 1.8l.7 3.2A1.4 1.4 0 0 1 19.1 10.5H4.9A1.4 1.4 0 0 1 3.5 9l.7-3.2z" />
            <path d="M4.9 10.5h14.2" />
            <path d="M13 16.5h2.5" />
          </svg>
          <span>Trở Lại Shop</span>
        </Link>
      </footer>
    </div>
  );
}
