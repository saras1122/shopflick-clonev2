"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useId, useState, type ChangeEvent } from "react";
import { Lightbox } from "@/components/catalog/Lightbox";
import { ProductImage } from "@/components/catalog/ProductImage";
import { isApiError } from "@/lib/api";
import { uploadImage } from "@/lib/queries";

export type ImageRef = { id: string; url: string };

export const MAX_IMAGES = 8;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

type Props = {
  images: ImageRef[];
  /** Always called with an update function, so uploads finishing together never overwrite each other. */
  onChange: (update: (previous: ImageRef[]) => ImageRef[]) => void;
  /** How many files are still uploading, so the form can wait for them before saving. */
  onUploadingChange?: (count: number) => void;
  error?: string;
};

/**
 * Product images (F8-AC6, F8-AC7): choosing several files uploads all of them, in the chosen order,
 * up to 8. Skipped and rejected files are named. The first image is the thumbnail; any image can be
 * removed or opened full size.
 */
export function ImagePicker({ images, onChange, onUploadingChange, error }: Props) {
  const inputId = useId();
  const [uploading, setUploading] = useState(0);
  useEffect(() => onUploadingChange?.(uploading), [uploading, onUploadingChange]);
  const [messages, setMessages] = useState<string[]>([]);
  const [preview, setPreview] = useState<number | null>(null);
  const room = MAX_IMAGES - images.length - uploading;

  const onFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    const problems: string[] = [];
    const valid = files.filter((file) => {
      if (!ACCEPTED.includes(file.type)) {
        problems.push(`${file.name}: only JPEG, PNG or WebP images can be used.`);
        return false;
      }
      if (file.size > MAX_BYTES) {
        problems.push(`${file.name}: larger than 5 MB.`);
        return false;
      }
      return true;
    });
    const taken = valid.slice(0, Math.max(0, room));
    const skipped = valid.slice(taken.length);
    if (skipped.length > 0) {
      problems.push(`Only ${MAX_IMAGES} images are allowed. Skipped: ${skipped.map((file) => file.name).join(", ")}.`);
    }
    setMessages(problems);
    if (taken.length === 0) return;

    setUploading((count) => count + taken.length);
    const results = await Promise.allSettled(taken.map((file) => uploadImage(file)));
    setUploading((count) => count - taken.length);

    const uploaded: ImageRef[] = [];
    const failed: string[] = [];
    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        uploaded.push({ id: result.value.id, url: result.value.url });
      } else {
        const reason = isApiError(result.reason) ? result.reason.detail : "upload failed";
        failed.push(`${taken[index]!.name}: ${reason}`);
      }
    });
    if (uploaded.length > 0) onChange((previous) => [...previous, ...uploaded].slice(0, MAX_IMAGES));
    if (failed.length > 0) setMessages((previous) => [...previous, ...failed]);
  };

  const remove = (index: number) => onChange((previous) => previous.filter((_, i) => i !== index));
  const errorId = `${inputId}-error`;

  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="mb-1 text-sm font-medium">
        Images ({images.length}/{MAX_IMAGES})
      </legend>
      <p className="mb-2 text-sm text-muted">JPEG, PNG or WebP, up to 5 MB each. The first image is the thumbnail.</p>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Chosen images">
        {images.map((image, index) => (
          <li key={image.id} className="relative">
            <button
              type="button"
              onClick={() => setPreview(index)}
              className="relative block aspect-square w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50"
            >
              <ProductImage src={image.url} alt={`Image ${index + 1}${index === 0 ? " (thumbnail)" : ""}`} sizes="120px" />
            </button>
            {index === 0 && (
              <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-ink px-1.5 py-0.5 text-xs font-semibold text-white">
                Thumbnail
              </span>
            )}
            <button
              type="button"
              onClick={() => remove(index)}
              aria-label={`Remove image ${index + 1}`}
              className="absolute -right-2 -top-2 rounded-full bg-white p-1 shadow ring-1 ring-gray-300 hover:bg-gray-100"
            >
              <X aria-hidden="true" size={14} />
            </button>
          </li>
        ))}
        {Array.from({ length: uploading }, (_, index) => (
          <li key={`uploading-${index}`} className="aspect-square animate-pulse rounded-lg bg-gray-200">
            <span className="sr-only">Uploading…</span>
          </li>
        ))}
      </ul>
      <label
        htmlFor={inputId}
        className={`mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full border border-gray-300 px-4 py-2 font-semibold hover:bg-gray-100 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 ${
          room <= 0 ? "pointer-events-none opacity-50" : ""
        }`}
      >
        <ImagePlus aria-hidden="true" size={18} />
        Add images
        <input
          id={inputId}
          type="file"
          multiple
          accept={ACCEPTED.join(",")}
          disabled={room <= 0}
          onChange={onFiles}
          className="sr-only"
        />
      </label>
      {uploading > 0 && (
        <p role="status" className="mt-2 text-sm text-muted">
          Uploading {uploading} {uploading === 1 ? "image" : "images"}…
        </p>
      )}
      {messages.length > 0 && (
        <ul role="alert" className="mt-2 list-disc pl-5 text-sm text-danger">
          {messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      {error && (
        <p id={errorId} className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      {preview !== null && images[preview] && (
        <Lightbox src={images[preview].url} alt={`Image ${preview + 1}`} onClose={() => setPreview(null)} />
      )}
    </fieldset>
  );
}
