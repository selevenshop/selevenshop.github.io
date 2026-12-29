"use client";
import { useState } from "react";
import { ImagePlus, Trash2, RotateCw } from "lucide-react";
export type Feedback = {
  id: string;
  version: string;
  name: string;
  content: string;
  date: string;
  count: number;
  images: string[];
};
export async function feedbackRequest(method: string, data: object) {
  const res = await fetch("/api/feedback", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await res.json();
  if (method === "PUT" && !("id" in data) && result.message === "Không thể thực hiện yêu cầu.")
    throw Error("Không tải được góp ý. Kiểm tra phiên bản Apps Script đang triển khai có hỗ trợ listFeedback.");
  if (!res.ok || !result.ok)
    throw Error(result.message || "Không thể xử lý góp ý. Vui lòng thử lại.");
  return result;
}
async function photo(file: File, rotate = false) {
  if (file.size > 20 * 1024 * 1024 || !file.type.startsWith("image/"))
    throw Error("Chọn ảnh tối đa 20 MB mỗi tệp.");
  const image = new Image(),
    url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas"),
      ctx = canvas.getContext("2d")!;
    for (const width of [1400, 1080, 800, 600, 400]) {
      const scale = Math.min(1, width / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      if (rotate) {
        const w = canvas.width;
        canvas.width = canvas.height;
        canvas.height = w;
      }
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (rotate) {
        ctx.translate(canvas.width, 0);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(image, 0, 0, canvas.height, canvas.width);
      } else ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const value = canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
      if (value && value.length <= 220000) return value;
    }
  } catch {
    throw Error("Không đọc được ảnh. Vui lòng chọn ảnh khác.");
  } finally {
    URL.revokeObjectURL(url);
  }
  throw Error("Ảnh quá lớn.");
}
const field =
  "mt-2 w-full rounded-xl border border-[#d5dfdc] bg-white p-3 font-normal outline-none focus:border-[#3b8d82]";
export function FeedbackForm({
  item,
  done,
}: {
  item?: Feedback;
  done?: () => void;
}) {
  const [name, setName] = useState(item?.name || ""),
    [content, setContent] = useState(item?.content || ""),
    [images, setImages] = useState<string[]>(item?.images || []);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [sent, setSent] = useState(false);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setSent(false);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }
  function picker(index?: number) {
    return (
      <input
        type="file"
        aria-label={
          index === undefined ? "Thêm ảnh" : "Thay ảnh " + (index + 1)
        }
        className="absolute inset-0 w-full cursor-pointer opacity-0"
        accept="image/*"
        multiple={index === undefined}
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = "";
          if (!files.length) return;
          run(async () => {
            if (index === undefined && files.length + images.length > 5)
              throw Error("Chỉ được thêm tối đa 5 ảnh.");
            const next = [...images];
            for (const file of files)
              next[index ?? next.length] = await photo(file);
            setImages(next);
          });
        }}
      />
    );
  }
  return (
    <form
      className="mt-6 text-sm text-[#163832]"
      onInput={() => setSent(false)}
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          if (!name.trim() || !content.trim())
            throw Error("Vui lòng nhập tên và nội dung.");
          await feedbackRequest(item ? "PATCH" : "POST", {
            id: item?.id,
            version: item?.version,
            name: name.trim(),
            content: content.trim(),
            images,
          });
          if (done) return done();
          setName("");
          setContent("");
          setImages([]);
          setSent(true);
        });
      }}
    >
      <fieldset disabled={busy} className="space-y-5 font-semibold">
        <label className="block">
          Tên
          <input
            required
            maxLength={120}
            autoComplete="name"
            className={field}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="block">
          Nội Dung
          <textarea
            required
            maxLength={5000}
            rows={5}
            className={field}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </label>
        <div>
          Ảnh{" "}
          <span className="font-normal text-[#526b66]">
            ({images.length}/5)
          </span>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {images.map((src, i) => (
              <div key={i}>
                <a
                  download={"gop-y-" + (i + 1) + ".jpg"}
                  href={"data:image/jpeg;base64," + src}
                >
                  <img
                    className="aspect-square w-full rounded-xl object-contain bg-stone-50"
                    alt={"Ảnh " + (i + 1)}
                    src={"data:image/jpeg;base64," + src}
                  />
                </a>
                <div className="flex justify-between py-2">
                  <label className="relative overflow-hidden focus-within:underline">
                    Thay ảnh{picker(i)}
                  </label>
                  <button
                    type="button"
                    aria-label={"Xoay ảnh " + (i + 1)}
                    onClick={() =>
                      run(async () => {
                        const bytes = Uint8Array.from(atob(src), (c) =>
                          c.charCodeAt(0),
                        );
                        const rotated = await photo(
                          new File([bytes], "feedback.jpg", {
                            type: "image/jpeg",
                          }),
                          true,
                        );
                        setImages(
                          images.map((s, j) => (i === j ? rotated : s)),
                        );
                      })
                    }
                  >
                    <RotateCw size={15} />
                  </button>
                  <button
                    type="button"
                    className="text-red-700"
                    onClick={() => setImages(images.filter((_, j) => j !== i))}
                  >
                    Xóa
                  </button>
                </div>
              </div>
            ))}
            {images.length < 5 && (
              <label className="relative flex min-h-24 items-center justify-center gap-2 rounded-xl border border-dashed border-[#9cb7af] focus-within:ring-2 hover:bg-teal-50">
                <ImagePlus size={18} />
                Thêm ảnh{picker()}
              </label>
            )}
          </div>
        </div>
        <div className="flex gap-3">
          {item && (
            <button
              type="button"
              className="flex items-center gap-2 text-red-700"
              onClick={() => {
                if (confirm("Xóa góp ý của " + item.name + "?"))
                  run(async () => {
                    await feedbackRequest("DELETE", {
                      id: item.id,
                      version: item.version,
                    });
                    done?.();
                  });
              }}
            >
              <Trash2 size={16} />
              Xóa
            </button>
          )}
          <button className="flex-1 rounded-full bg-[#163832] py-3 text-white hover:bg-[#24594f] disabled:opacity-60">
            {busy ? "Đang xử lý…" : item ? "Lưu" : "Gửi"}
          </button>
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="mt-3 text-red-700">
          {error}
        </p>
      )}
      {sent && (
        <p role="status" className="mt-3">
          Cảm ơn bạn đã gửi góp ý cho Seleven Shop!
        </p>
      )}
    </form>
  );
}
