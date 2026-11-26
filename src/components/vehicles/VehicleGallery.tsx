import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useState } from "react";

function extensionOf(blob: Blob, url: string) {
  const fromType = blob.type.split("/")[1]?.split("+")[0];
  if (fromType && /^[a-z0-9]+$/i.test(fromType)) return fromType === "jpeg" ? "jpg" : fromType;
  const match = /\.([a-z0-9]{3,4})(?:\?|$)/i.exec(url);
  return match?.[1] ?? "jpg";
}

/**
 * Saves an image without navigating away: the file is fetched, turned into a blob and
 * saved through a temporary link, so the page never reloads or changes.
 */
async function saveImage(url: string, baseName: string) {
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(String(response.status));
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${baseName}.${extensionOf(blob, url)}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  } catch {
    // Blocked by the host (CORS): fall back to a new tab so this page still stays put.
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "vehicle";

export function VehicleGallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const total = images.length;

  const step = (delta: number) => setActive((i) => (i + delta + total) % total);

  const name = slug(alt);
  const downloadCurrent = () => {
    const url = images[active];
    if (url) void saveImage(url, `${name}-${active + 1}`);
  };
  const downloadAll = async () => {
    setBusy(true);
    for (let i = 0; i < images.length; i++) {
      await saveImage(images[i]!, `${name}-${i + 1}`);
      await new Promise((r) => setTimeout(r, 400));
    }
    setBusy(false);
  };

  return (
    <div>
      <div className="glass relative overflow-hidden rounded-3xl p-2">
        <img
          src={images[active] ?? "/placeholder-vehicle.svg"}
          alt={`${alt} — image ${active + 1} of ${total}`}
          width={1024}
          height={640}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = "/placeholder-vehicle.svg";
          }}
          className="aspect-[16/10] w-full rounded-2xl object-cover"
        />
        {total > 0 && (
          <button
            type="button"
            onClick={downloadCurrent}
            aria-label="Download this image"
            className="icon-btn absolute top-4 right-4 size-10"
          >
            <Download className="size-5" />
          </button>
        )}
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous image"
              className="icon-btn absolute top-1/2 left-4 size-10 -translate-y-1/2"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next image"
              className="icon-btn absolute top-1/2 right-4 size-10 -translate-y-1/2"
            >
              <ChevronRight className="size-5" />
            </button>
            <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-brand/70 px-3 py-1 text-xs font-medium text-mist">
              {active + 1} / {total}
            </span>
          </>
        )}
      </div>

      {total > 1 && (
        <button
          type="button"
          onClick={() => void downloadAll()}
          disabled={busy}
          className="btn-glass mt-3 w-full px-4 py-2 text-xs"
        >
          <Download className="size-4" aria-hidden="true" />
          {busy ? "Downloading…" : `Download all ${total} photos`}
        </button>
      )}

      {total > 1 && (
        <div className="mt-3 grid grid-cols-3 gap-3">
          {images.map((image, index) => (
            <button
              key={image + index}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show image ${index + 1}`}
              className={`overflow-hidden rounded-xl transition ${
                index === active ? "ring-2 ring-accent" : "opacity-70 hover:opacity-100"
              }`}
            >
              <img
                src={image}
                alt=""
                loading="lazy"
                width={512}
                height={320}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/placeholder-vehicle.svg";
                }}
                className="aspect-[3/2] w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
