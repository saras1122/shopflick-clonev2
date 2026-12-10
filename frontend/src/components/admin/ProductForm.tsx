"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { TextField } from "@/components/auth/TextField";
import { isApiError } from "@/lib/api";
import { useCategories, useSaveProduct } from "@/lib/queries";
import { productSchema, type ProductInput } from "@/lib/schemas";
import type { AdminProductDto } from "@/lib/types";
import { ImagePicker, type ImageRef } from "./ImagePicker";

const FIELDS = ["name", "brand", "categorySlug", "images", "mrp", "sellingPrice", "stock", "description"] as const;

/** The server names `imageIds`; the form calls the same thing `images`. */
const formField = (field: string) => (field === "imageIds" ? "images" : FIELDS.find((f) => f === field));

type Props = { product?: AdminProductDto; onDone: () => void };

/**
 * Upload Product and Edit (F8-AC2, F8-AC3, F8-AC10). The schema mirrors the server; the server's
 * own field errors land under the same fields, and a stale edit says so instead of overwriting.
 */
export function ProductForm({ product, onDone }: Props) {
  const categories = useCategories();
  const save = useSaveProduct();
  const [uploading, setUploading] = useState(0);
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    control,
    formState: { errors, isSubmitted },
  } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: product
      ? {
          name: product.name,
          brand: product.brand,
          categorySlug: product.category.slug,
          images: product.images,
          mrp: product.mrp,
          sellingPrice: product.sellingPrice,
          stock: product.stock,
          description: product.description ?? "",
        }
      : { name: "", brand: "", categorySlug: "", images: [], description: "" },
  });
  const images = useWatch({ control, name: "images" });

  const onImages = (update: (previous: ImageRef[]) => ImageRef[]) =>
    setValue("images", update(getValues("images")), { shouldDirty: true, shouldValidate: isSubmitted });

  const onSubmit = handleSubmit((values) => {
    if (uploading > 0) return; // the new images would be lost
    save.mutate(
      {
        id: product?.id,
        product: {
          name: values.name,
          brand: values.brand,
          categorySlug: values.categorySlug,
          imageIds: values.images.map((image) => image.id),
          mrp: values.mrp,
          sellingPrice: values.sellingPrice,
          stock: values.stock,
          description: values.description || undefined,
          version: product?.version,
        },
      },
      {
        onSuccess: () => {
          toast.success(product ? "Product updated" : "Product uploaded");
          onDone();
        },
        onError: (error) => {
          if (!isApiError(error)) {
            setError("root", { message: "Something went wrong. Please try again." });
            return;
          }
          if (error.code === "CONCURRENT_UPDATE") {
            setError("root", {
              message: "Someone else changed this product while you were editing. Close the form and open it again.",
            });
            return;
          }
          let shown = false;
          for (const fieldError of error.errors) {
            const field = formField(fieldError.field);
            if (field) {
              setError(field, { type: "server", message: fieldError.message });
              shown = true;
            }
          }
          if (!shown) setError("root", { message: error.detail });
        },
      },
    );
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      {errors.root?.message && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger sm:col-span-2">
          {errors.root.message}
        </p>
      )}
      <div className="sm:col-span-2">
        <TextField label="Product name" maxLength={200} error={errors.name?.message} {...register("name")} />
      </div>
      <TextField label="Brand" maxLength={100} error={errors.brand?.message} {...register("brand")} />
      <SelectField
        label="Category"
        error={errors.categorySlug?.message}
        options={
          categories.data
            ? categories.data.map((c) => ({ value: c.slug, label: c.label }))
            : product
              ? [{ value: product.category.slug, label: product.category.label }]
              : []
        }
        {...register("categorySlug")}
      />
      <TextField
        label="MRP (₹)"
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        error={errors.mrp?.message}
        {...register("mrp", { valueAsNumber: true })}
      />
      <TextField
        label="Selling price (₹)"
        type="number"
        inputMode="decimal"
        min={0}
        step="0.01"
        error={errors.sellingPrice?.message}
        {...register("sellingPrice", { valueAsNumber: true })}
      />
      <TextField
        label="Stock"
        type="number"
        inputMode="numeric"
        min={0}
        step="1"
        error={errors.stock?.message}
        {...register("stock", { valueAsNumber: true })}
      />
      <div className="sm:col-span-2">
        <ImagePicker images={images} onChange={onImages} onUploadingChange={setUploading} error={errors.images?.message ?? errors.images?.root?.message} />
      </div>
      <TextArea label="Description (optional)" error={errors.description?.message} {...register("description")} />
      <div className="flex justify-end gap-3 sm:col-span-2">
        <button type="button" onClick={onDone} className="rounded-full border border-gray-300 px-5 py-2 font-semibold hover:bg-gray-100">
          Cancel
        </button>
        <button
          type="submit"
          disabled={save.isPending || uploading > 0}
          className="rounded-full bg-brand px-5 py-2 font-semibold text-brand-ink disabled:opacity-60"
        >
          {save.isPending ? "Saving…" : uploading > 0 ? "Waiting for images…" : product ? "Save changes" : "Upload product"}
        </button>
      </div>
    </form>
  );
}

type SelectProps = React.ComponentProps<"select"> & { label: string; error?: string; options: { value: string; label: string }[] };

function SelectField({ label, error, options, id, ...props }: SelectProps) {
  const inputId = id ?? `select-${props.name}`;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className="rounded-lg border border-gray-300 bg-white px-3 py-2 aria-invalid:border-danger"
        {...props}
      >
        <option value="">Choose a category</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${inputId}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function TextArea({ label, error, id, ...props }: React.ComponentProps<"textarea"> & { label: string; error?: string }) {
  const inputId = id ?? `textarea-${props.name}`;
  return (
    <div className="flex flex-col gap-1 sm:col-span-2">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={inputId}
        rows={4}
        maxLength={4000}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        className="rounded-lg border border-gray-300 px-3 py-2 aria-invalid:border-danger"
        {...props}
      />
      {error && (
        <p id={`${inputId}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
