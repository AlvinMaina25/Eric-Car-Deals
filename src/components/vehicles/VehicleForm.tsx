import { Loader2, Upload, X } from "lucide-react";
import { type InputHTMLAttributes, type ReactNode, useEffect, useRef, useState } from "react";

import { PhotoUploadStatus } from "@/components/vehicles/PhotoUploadStatus";
import { normalizeBrand } from "@/lib/brands";
import { useImageUploads } from "@/hooks/useImageUploads";
import {
  ACCEPTED_FORMATS_TEXT,
  IMAGE_ACCEPT_ATTRIBUTE,
  MAX_ORIGINAL_BYTES,
} from "@/lib/images/validate";
import type { BodyStyle, FuelType, Transmission, Vehicle, VehicleStatus } from "@/data/types";

export interface VehicleFormValues {
  make: string;
  model: string;
  trim: string;
  year: number;
  price: number;
  mileage: number;
  bodyStyle: BodyStyle;
  fuel: FuelType;
  transmission: Transmission;
  engine: string;
  drivetrain: string;
  exteriorColor: string;
  location: string;
  status: VehicleStatus;
  featured: boolean;
  badge: string;
  description: string;
  highlights: string[];
  images: string[];
}

export const emptyVehicleForm: VehicleFormValues = {
  make: "",
  model: "",
  trim: "",
  year: new Date().getFullYear(),
  price: 50000,
  mileage: 0,
  bodyStyle: "Saloon",
  fuel: "Petrol",
  transmission: "Automatic",
  engine: "",
  drivetrain: "",
  exteriorColor: "",
  location: "Nairobi Showroom",
  status: "available",
  featured: false,
  badge: "",
  description: "",
  highlights: [],
  images: [],
};

/** Converts form state into a payload safe for exactOptionalPropertyTypes — omits `badge` entirely when blank. */
export function vehicleFormToPayload(
  values: VehicleFormValues,
): Omit<VehicleFormValues, "badge"> & { badge?: string } {
  const { badge, ...rest } = values;
  return badge ? { ...rest, badge } : { ...rest };
}

export function vehicleToForm(vehicle: Vehicle): VehicleFormValues {
  return {
    make: vehicle.make,
    model: vehicle.model,
    trim: vehicle.trim,
    year: vehicle.year,
    price: vehicle.price,
    mileage: vehicle.mileage,
    bodyStyle: vehicle.bodyStyle,
    fuel: vehicle.fuel,
    transmission: vehicle.transmission,
    engine: vehicle.engine,
    drivetrain: vehicle.drivetrain,
    exteriorColor: vehicle.exteriorColor,
    location: vehicle.location,
    status: vehicle.status,
    featured: vehicle.featured,
    badge: vehicle.badge ?? "",
    description: vehicle.description,
    highlights: vehicle.highlights,
    images: vehicle.images,
  };
}

const bodyStyles: BodyStyle[] = ["Saloon", "Hatchback", "SUV", "Station Wagon", "Pickup"];
const fuels: FuelType[] = ["Petrol", "Hybrid", "Electric"];
const transmissions: Transmission[] = ["Automatic", "Manual"];
const statuses: VehicleStatus[] = ["available", "reserved", "sold"];

const MIN_IMAGES_PER_LISTING = 3;
const MAX_IMAGES_PER_LISTING = 10;

/**
 * Number box you can simply type in: no stuck leading zero, no spinner arrows, and the
 * box can be emptied. Reports 0 while empty (the "required" check then blocks submitting).
 */
function NumberInput({
  value,
  onChange,
  decimal = false,
  ...rest
}: {
  value: number;
  onChange: (next: number) => void;
  decimal?: boolean;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">) {
  const [text, setText] = useState(value ? String(value) : "");
  useEffect(() => {
    if (Number(text || 0) !== value) setText(value ? String(value) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <input
      {...rest}
      type="text"
      inputMode={decimal ? "decimal" : "numeric"}
      value={text}
      onChange={(e) => {
        let t = e.target.value.replace(decimal ? /[^0-9.]/g : /[^0-9]/g, "");
        if (decimal) {
          const [whole = "", ...rest] = t.split(".");
          t = rest.length ? `${whole}.${rest.join("")}` : whole;
        }
        setText(t);
        onChange(t === "" || t === "." ? 0 : Number(t));
      }}
    />
  );
}

export function VehicleForm({
  initial,
  onSubmit,
  submitLabel,
  pending,
  mode = "admin",
}: {
  initial: VehicleFormValues;
  onSubmit: (values: VehicleFormValues) => void;
  submitLabel: string;
  pending: boolean;
  /** "seller" hides admin-only curation controls (status, badge, featured) and shows a review notice. */
  mode?: "admin" | "seller";
}) {
  const [form, setForm] = useState<VehicleFormValues>(initial);
  const [highlightsText, setHighlightsText] = useState(initial.highlights.join("\n"));
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Photos are validated, compressed in the browser (see src/lib/images) and then uploaded.
  const {
    items: uploadItems,
    busy: uploading,
    startUploads,
    dismiss: dismissUpload,
    discardUploaded,
  } = useImageUploads((urls) =>
    setForm((current) => ({ ...current, images: [...current.images, ...urls] })),
  );

  const removeImage = (src: string) => {
    setForm((current) => ({ ...current, images: current.images.filter((img) => img !== src) }));
    // Uploaded in this session and never saved → safe to delete from storage right away.
    discardUploaded(src);
  };

  /** Used by the file picker, mobile camera/library, multi-select and drag-and-drop alike. */
  const handleFiles = (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    const files = Array.from(fileList);
    const remainingSlots = MAX_IMAGES_PER_LISTING - form.images.length;

    if (remainingSlots <= 0) {
      setUploadError(`You can add up to ${MAX_IMAGES_PER_LISTING} photos per listing.`);
    } else {
      const candidates = files.slice(0, remainingSlots);
      const skippedForCount = files.length - candidates.length;
      if (skippedForCount > 0) {
        setUploadError(
          `${skippedForCount} file(s) skipped — ${MAX_IMAGES_PER_LISTING} photo max per listing.`,
        );
      }
      // Format/size/corruption checks happen per file inside the upload pipeline and are shown per file.
      void startUploads(candidates);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <form
      className="space-y-8"
      onSubmit={(e) => {
        e.preventDefault();
        if (form.images.length < MIN_IMAGES_PER_LISTING) {
          setFormError(
            `Add at least ${MIN_IMAGES_PER_LISTING} photos before publishing this listing — ${form.images.length} added so far.`,
          );
          return;
        }
        setFormError(null);
        onSubmit({
          ...form,
          make: normalizeBrand(form.make),
          highlights: highlightsText
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
        });
      }}
    >
      <section>
        <h2 className="font-heading text-lg font-semibold">Overview</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Make (brand)">
            <input
              required
              className="field"
              value={form.make}
              onChange={(e) => setForm({ ...form, make: e.target.value })}
            />
          </Field>
          <Field label="Model">
            <input
              required
              className="field"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
            />
          </Field>
          <Field label="Year">
            <NumberInput
              required
              className="field"
              pattern="(19|20)[0-9]{2}"
              title="Enter a 4-digit year, e.g. 2019"
              value={form.year}
              onChange={(n) => setForm({ ...form, year: n })}
            />
          </Field>
          <Field label="Price (KES)">
            <NumberInput
              required
              className="field"
              value={form.price}
              onChange={(n) => setForm({ ...form, price: n })}
            />
          </Field>
          <Field label="Mileage">
            <NumberInput
              required
              className="field"
              value={form.mileage}
              onChange={(n) => setForm({ ...form, mileage: n })}
            />
          </Field>
        </div>
      </section>

      <section>
        <h2 className="font-heading text-lg font-semibold">Specification</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Body style">
            <select
              className="field appearance-none bg-brand"
              value={form.bodyStyle}
              onChange={(e) => setForm({ ...form, bodyStyle: e.target.value as BodyStyle })}
            >
              {bodyStyles.map((style) => (
                <option key={style}>{style}</option>
              ))}
            </select>
          </Field>
          <Field label="Fuel">
            <select
              className="field appearance-none bg-brand"
              value={form.fuel}
              onChange={(e) => setForm({ ...form, fuel: e.target.value as FuelType })}
            >
              {fuels.map((fuel) => (
                <option key={fuel}>{fuel}</option>
              ))}
            </select>
          </Field>
          <Field label="Transmission">
            <select
              className="field appearance-none bg-brand"
              value={form.transmission}
              onChange={(e) => setForm({ ...form, transmission: e.target.value as Transmission })}
            >
              {transmissions.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Engine">
            <input
              required
              className="field"
              value={form.engine}
              onChange={(e) => setForm({ ...form, engine: e.target.value })}
            />
          </Field>
          <Field label="Exterior color">
            <input
              required
              className="field"
              value={form.exteriorColor}
              onChange={(e) => setForm({ ...form, exteriorColor: e.target.value })}
            />
          </Field>
          <Field label="Location">
            <input
              required
              className="field"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </Field>
          {mode === "admin" && (
            <Field label="Status">
              <select
                className="field appearance-none bg-brand"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as VehicleStatus })}
              >
                {statuses.map((status) => (
                  <option key={status} value={status} className="capitalize">
                    {status}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
      </section>

      <section>
        <h2 className="font-heading text-lg font-semibold">Listing content</h2>
        {mode === "seller" && (
          <p className="mt-1 text-sm text-mist">
            Your listing will be reviewed by our team before it appears publicly. This usually takes
            less than a day.
          </p>
        )}
        {mode === "admin" && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Badge (optional)">
              <input
                className="field"
                placeholder="e.g. Flagship"
                value={form.badge}
                onChange={(e) => setForm({ ...form, badge: e.target.value })}
              />
            </Field>
            <label className="flex items-center gap-2 self-end pb-2.5 text-sm text-mist">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="size-4 rounded border-border accent-accent"
              />
              Feature on homepage
            </label>
          </div>
        )}
        <div className="mt-4">
          <Field label="Description">
            <textarea
              required
              rows={4}
              className="field resize-none"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Highlights (optional, one per line)">
            <textarea
              rows={4}
              className="field resize-none"
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
            />
          </Field>
        </div>
      </section>

      <section>
        <h2 className="font-heading text-lg font-semibold">Gallery</h2>
        <p className="mt-1 text-sm text-mist">
          Upload real photos of this car. {form.images.length}/{MAX_IMAGES_PER_LISTING} added —
          minimum {MIN_IMAGES_PER_LISTING} required. {ACCEPTED_FORMATS_TEXT}, up to{" "}
          {MAX_ORIGINAL_BYTES / (1024 * 1024)}MB each — photos are optimised automatically without
          visible quality loss. First photo is the cover image.
        </p>

        {form.images.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {form.images.map((src, index) => (
              <div key={src + index} className="group relative overflow-hidden rounded-xl">
                <img
                  src={src}
                  alt=""
                  className="aspect-[4/3] w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/placeholder-vehicle.svg";
                  }}
                />
                <button
                  type="button"
                  onClick={() => removeImage(src)}
                  aria-label="Remove photo"
                  className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-brand/80 text-foreground opacity-0 transition group-hover:opacity-100"
                >
                  <X className="size-3.5" />
                </button>
                {index === 0 && (
                  <span className="absolute bottom-1.5 left-1.5 rounded-full bg-accent/90 px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
                    Cover
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mt-4">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploading && form.images.length < MAX_IMAGES_PER_LISTING) setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              if (uploading || form.images.length >= MAX_IMAGES_PER_LISTING) return;
              handleFiles(e.dataTransfer.files);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-sm transition hover:border-accent hover:text-foreground ${
              dragActive ? "border-accent text-foreground" : "border-border text-mist"
            } ${
              uploading || form.images.length >= MAX_IMAGES_PER_LISTING
                ? "pointer-events-none opacity-60"
                : "cursor-pointer"
            }`}
          >
            {uploading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Processing photos…
              </>
            ) : (
              <>
                <Upload className="size-4" />
                {form.images.length >= MAX_IMAGES_PER_LISTING
                  ? "Photo limit reached"
                  : "Click to upload photos, or drop them here"}
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={IMAGE_ACCEPT_ATTRIBUTE}
              className="hidden"
              disabled={uploading || form.images.length >= MAX_IMAGES_PER_LISTING}
              onChange={(e) => handleFiles(e.target.files)}
            />
          </label>
          {uploadError && <p className="mt-2 text-sm text-destructive">{uploadError}</p>}
          <PhotoUploadStatus items={uploadItems} onDismiss={dismissUpload} />
        </div>
      </section>

      {formError && <p className="text-sm text-destructive">{formError}</p>}
      <button type="submit" disabled={pending || uploading} className="btn-accent">
        {pending ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="label-xs mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}
