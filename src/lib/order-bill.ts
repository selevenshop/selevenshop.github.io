// Keep payment images separate from the order snapshot and browser storage.
export async function encodeBill(file: File) {
  if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024)
    throw Error("Vui lòng chọn ảnh bill tối đa 20 MB.");
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw Error();
    for (const limit of [1800, 1440, 1080]) {
      const scale = Math.min(
        1,
        limit / Math.max(image.naturalWidth, image.naturalHeight),
      );
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/jpeg", 0.84).split(",")[1];
      if (data && data.length <= 1200000) return data;
    }
  } catch {
    throw Error("Không đọc được ảnh bill. Hãy chọn ảnh JPG hoặc PNG.");
  } finally {
    URL.revokeObjectURL(url);
  }
  throw Error("Ảnh bill quá lớn. Hãy chọn ảnh nhỏ hơn.");
}
