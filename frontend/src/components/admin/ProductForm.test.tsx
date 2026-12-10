import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { useSaveProduct } from "@/lib/queries";
import { adminProduct, category } from "@/test/fixtures";
import { server } from "@/test/server";
import { renderHookWithClient, renderWithClient } from "@/test/utils";
import { ImagePicker, type ImageRef } from "./ImagePicker";
import { ProductForm } from "./ProductForm";
import { ProductFormDialog } from "./ProductFormDialog";

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

// jsdom cannot stream multipart bodies to MSW, so I1 itself is replaced here; the backend tests
// (AdminImageIntegrationTest) cover the real multipart upload.
const upload = vi.hoisted(() => ({ fn: vi.fn<(file: File) => Promise<unknown>>() }));
vi.mock("@/lib/queries", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/queries")>()),
  uploadImage: (file: File) => upload.fn(file),
}));

/** Answers I1 with an id made from the file name, after `wait` ms for that name (default 0). */
function imageServer(wait: Record<string, number> = {}) {
  const names: string[] = [];
  upload.fn.mockImplementation(async (file: File) => {
    names.push(file.name);
    await new Promise((resolve) => setTimeout(resolve, wait[file.name] ?? 0));
    const id = `id-${file.name}`;
    return { id, url: `/api/images/${id}`, contentType: file.type, sizeBytes: file.size };
  });
  return names;
}

const png = (name: string, size = 10) => new File([new Uint8Array(size)], name, { type: "image/png" });

function Harness({ initial = [] }: { initial?: ImageRef[] }) {
  const [images, setImages] = useState<ImageRef[]>(initial);
  return <ImagePicker images={images} onChange={(update) => setImages(update)} />;
}

const chosen = () => within(screen.getByRole("list", { name: "Chosen images" })).queryAllByRole("button", { name: /^Image \d/ });

beforeEach(() => {
  upload.fn.mockReset();
  Object.values(toast).forEach((fn) => fn.mockReset());
  document.cookie = "XSRF-TOKEN=t; path=/";
  server.use(http.get("*/api/categories", () => HttpResponse.json([category("earphones"), category("speakers")])));
});

// TC-ADM-P-15 (F8-AC6)
describe("ImagePicker", () => {
  it("uploads every file chosen at once, in the chosen order, even when they finish out of order", async () => {
    const uploaded = imageServer({ "a.png": 60, "b.png": 0, "c.png": 30 });
    const user = userEvent.setup();
    render(<Harness />);
    await user.upload(screen.getByLabelText("Add images"), [png("a.png"), png("b.png"), png("c.png")]);
    await waitFor(() => expect(chosen()).toHaveLength(3));
    expect(uploaded.sort()).toEqual(["a.png", "b.png", "c.png"]);
    expect(chosen()[0]).toHaveAccessibleName("Image 1 (thumbnail)");
    expect(screen.getAllByRole("img").map((img) => img.getAttribute("src"))).toEqual([
      "/api/images/id-a.png",
      "/api/images/id-b.png",
      "/api/images/id-c.png",
    ]);
    expect(screen.getByText("Thumbnail")).toBeInTheDocument();
  });

  it("keeps images from two quick choices that upload at the same time", async () => {
    imageServer({ "a.png": 50 });
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByLabelText("Add images");
    await user.upload(input, [png("a.png")]);
    await user.upload(input, [png("b.png")]);
    await waitFor(() => expect(chosen()).toHaveLength(2));
  });

  it("keeps 8 of 10 and names the two it skipped", async () => {
    const uploaded = imageServer();
    const user = userEvent.setup();
    render(<Harness />);
    const files = Array.from({ length: 10 }, (_, i) => png(`p${i + 1}.png`));
    await user.upload(screen.getByLabelText("Add images"), files);
    expect(await screen.findByText("Only 8 images are allowed. Skipped: p9.png, p10.png.")).toBeInTheDocument();
    await waitFor(() => expect(chosen()).toHaveLength(8));
    expect(uploaded).toHaveLength(8);
    expect(screen.getByLabelText("Add images")).toBeDisabled();
    expect(screen.getByText("Images (8/8)")).toBeInTheDocument();
  });

  it("rejects wrong types and big files by name, and shows the server's refusal", async () => {
    upload.fn.mockRejectedValue(
      new ApiError(415, { code: "UNSUPPORTED_MEDIA_TYPE", detail: "Only JPEG, PNG and WebP images are accepted." }),
    );
    const user = userEvent.setup({ applyAccept: false });
    render(<Harness />);
    await user.upload(screen.getByLabelText("Add images"), [
      new File(["GIF89a"], "anim.gif", { type: "image/gif" }),
      png("huge.png", 5 * 1024 * 1024 + 1),
      png("fake.png"),
    ]);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("anim.gif: only JPEG, PNG or WebP images can be used.");
    expect(alert).toHaveTextContent("huge.png: larger than 5 MB.");
    await waitFor(() => expect(alert).toHaveTextContent("fake.png: Only JPEG, PNG and WebP images are accepted."));
    expect(chosen()).toHaveLength(0);
  });

  it("removes an image, and the next one becomes the thumbnail", async () => {
    const user = userEvent.setup();
    render(<Harness initial={[{ id: "a", url: "/api/images/a" }, { id: "b", url: "/api/images/b" }]} />);
    await user.click(screen.getByRole("button", { name: "Remove image 1" }));
    expect(chosen()).toHaveLength(1);
    expect(chosen()[0]).toHaveAccessibleName("Image 1 (thumbnail)");
    expect(screen.getByRole("img")).toHaveAttribute("src", "/api/images/b");
  });
});

// TC-ADM-P-16 (F8-AC7)
describe("image preview", () => {
  it("opens full size from a thumbnail, closes with Esc without closing the form, and returns focus", async () => {
    const user = userEvent.setup();
    renderWithClient(<ProductFormDialog product={adminProduct({ name: "Pods" })} onClose={vi.fn()} />);
    const thumbnail = screen.getByRole("button", { name: "Image 2" });
    await user.click(thumbnail);
    expect(screen.getByRole("dialog", { name: "Image 2" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Image 2" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Edit Pods" })).toBeInTheDocument();
    expect(thumbnail).toHaveFocus();
  });
});

// TC-ADM-P-14 (F8-AC2, F8-AC3, F8-AC10)
describe("ProductForm", () => {
  it("checks every field like the server before sending anything", async () => {
    let calls = 0;
    server.use(http.post("*/api/admin/products", () => { calls += 1; return HttpResponse.json({}); }));
    const user = userEvent.setup();
    renderWithClient(<ProductForm onDone={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Upload product" }));
    expect(await screen.findByText("Enter the product name")).toBeInTheDocument();
    expect(screen.getByText("Enter the brand")).toBeInTheDocument();
    expect(screen.getByText("Choose a category", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("Add at least one image")).toBeInTheDocument();
    expect(screen.getByText("Enter the MRP")).toBeInTheDocument();
    expect(screen.getByText("Enter the stock")).toBeInTheDocument();

    // Typed one key at a time, jsdom drops the "100." step of a number input, so set whole values.
    fireEvent.change(screen.getByLabelText("MRP (₹)"), { target: { value: "100" } });
    fireEvent.change(screen.getByLabelText("Selling price (₹)"), { target: { value: "100.5" } });
    fireEvent.change(screen.getByLabelText("Stock"), { target: { value: "1.5" } });
    await user.click(screen.getByRole("button", { name: "Upload product" }));
    expect(await screen.findByText("Selling price must not be more than the MRP")).toBeInTheDocument();
    expect(screen.getByText("Stock must be a whole number")).toBeInTheDocument();
    expect(calls).toBe(0);
  });

  it("waits for images still uploading before it can save (#33)", async () => {
    let finish: (value: unknown) => void = () => {};
    upload.fn.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    const user = userEvent.setup();
    renderWithClient(<ProductForm onDone={vi.fn()} />);
    await user.upload(screen.getByLabelText("Add images"), [png("slow.png")]);
    expect(await screen.findByRole("button", { name: "Waiting for images…" })).toBeDisabled();
    finish({ id: "id-slow", url: "/api/images/id-slow" });
    expect(await screen.findByRole("button", { name: "Upload product" })).toBeEnabled();
  });

  it("uploads a product and closes", async () => {
    imageServer();
    let body: unknown;
    server.use(
      http.post("*/api/admin/products", async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(adminProduct({ id: 50 }), { status: 201 });
      }),
    );
    const onDone = vi.fn();
    const user = userEvent.setup();
    renderWithClient(<ProductForm onDone={onDone} />);
    await user.type(screen.getByLabelText("Product name"), "  Rockerz 450 ");
    await user.type(screen.getByLabelText("Brand"), "boAt");
    await user.selectOptions(await screen.findByLabelText("Category"), "speakers");
    await user.type(screen.getByLabelText("MRP (₹)"), "2990");
    fireEvent.change(screen.getByLabelText("Selling price (₹)"), { target: { value: "1499.50" } });
    await user.type(screen.getByLabelText("Stock"), "12");
    await user.upload(screen.getByLabelText("Add images"), [png("front.png"), png("back.png")]);
    await waitFor(() => expect(chosen()).toHaveLength(2));
    // The button reads "Waiting for images…" until the picker reports its uploads done (#33), a render later.
    await user.click(await screen.findByRole("button", { name: "Upload product" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith("Product uploaded");
    expect(body).toEqual({
      name: "Rockerz 450",
      brand: "boAt",
      categorySlug: "speakers",
      imageIds: ["id-front.png", "id-back.png"],
      mrp: 2990,
      sellingPrice: 1499.5,
      stock: 12,
    });
  });

  it("edits with the version it was given and maps server errors to fields", async () => {
    let body: Record<string, unknown> = {};
    server.use(
      http.put("*/api/admin/products/5", async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(
          {
            code: "VALIDATION_FAILED",
            detail: "Some fields are not valid.",
            errors: [
              { field: "name", message: "is already used" },
              { field: "imageIds", message: "must name existing images" },
            ],
          },
          { status: 400 },
        );
      }),
    );
    const user = userEvent.setup();
    renderWithClient(<ProductForm product={adminProduct({ id: 5, name: "Pods", category: { slug: "earphones", label: "Earphones" } })} onDone={vi.fn()} />);
    expect(screen.getByLabelText("Product name")).toHaveValue("Pods");
    await waitFor(() => expect(screen.getByLabelText("Category")).toHaveValue("earphones"));
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("is already used")).toBeInTheDocument();
    expect(screen.getByText("must name existing images")).toBeInTheDocument();
    expect(body.version).toBe(3);
    expect(body.imageIds).toEqual(["a", "b"]);
  });

  it("says when someone else changed the product first", async () => {
    server.use(
      http.put("*/api/admin/products/5", () =>
        HttpResponse.json({ code: "CONCURRENT_UPDATE", detail: "Someone else changed this product.", errors: [] }, { status: 409 }),
      ),
    );
    const onDone = vi.fn();
    const user = userEvent.setup();
    renderWithClient(<ProductForm product={adminProduct({ id: 5 })} onDone={onDone} />);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Someone else changed this product while you were editing.");
    expect(onDone).not.toHaveBeenCalled();
  });
});

// TC-ADM-P-17 (F8-AC8)
describe("useSaveProduct", () => {
  it("makes the admin grid and every storefront view ask again", async () => {
    server.use(http.post("*/api/admin/products", () => HttpResponse.json(adminProduct(), { status: 201 })));
    const { result, client } = renderHookWithClient(() => useSaveProduct());
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await act(() =>
      result.current.mutateAsync({
        product: { name: "A", brand: "B", categorySlug: "speakers", imageIds: ["x"], mrp: 1, sellingPrice: 1, stock: 1 },
      }),
    );
    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([["admin-products"], ["products"], ["product"], ["recommendations"], ["categories"]]),
    );
  });
});
