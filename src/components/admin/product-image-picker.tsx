
"use client";

import { useEffect, useRef, useState } from "react";
import Cropper from "react-easy-crop";
import {
  Camera,
  ImagePlus,
  Crop,
  Trash2,
  Star,
  X,
  ZoomIn,
  Upload,
} from "lucide-react";

type CropPixels = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type PhotoItem = {
  id: string;
  file: File;
  previewUrl: string;
};

type Props = {
  onChange: (files: File[]) => void;
};

const MAX_IMAGES = 8;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

async function createCroppedFile(
  imageUrl: string,
  area: CropPixels,
  originalFile: File
): Promise<File> {
  const image = new window.Image();
  image.src = imageUrl;

  await image.decode();

  const canvas = document.createElement("canvas");

  const scale = Math.min(
    1,
    2000 / Math.max(area.width, area.height)
  );

  canvas.width = Math.max(
    1,
    Math.round(area.width * scale)
  );

  canvas.height = Math.max(
    1,
    Math.round(area.height * scale)
  );

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to process this photograph.");
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  context.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    canvas.width,
    canvas.height
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error("Image cropping failed."));
        }
      },
      "image/jpeg",
      0.86
    );
  });

  const originalName = originalFile.name.replace(/\.[^.]+$/, "");

  return new File(
    [blob],
    `${originalName}-cropped.jpg`,
    {
      type: "image/jpeg",
      lastModified: Date.now(),
    }
  );
}

export function ProductImagePicker({
  onChange,
}: Props) {
  const [items, setItems] = useState<PhotoItem[]>([]);
  const itemsRef = useRef<PhotoItem[]>([]);

  const uploadInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState(4 / 5);
  const [croppedArea, setCroppedArea] =
    useState<CropPixels | null>(null);
  const [savingCrop, setSavingCrop] = useState(false);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  function commit(nextItems: PhotoItem[]) {
    const nextUrls = new Set(
      nextItems.map((item) => item.previewUrl)
    );

    itemsRef.current.forEach((item) => {
      if (!nextUrls.has(item.previewUrl)) {
        URL.revokeObjectURL(item.previewUrl);
      }
    });

    itemsRef.current = nextItems;
    setItems(nextItems);
    onChange(nextItems.map((item) => item.file));
  }

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;

    setMessage("");

    const selected = Array.from(fileList);
    const availableSlots = MAX_IMAGES - items.length;

    if (availableSlots <= 0) {
      setMessage("Maximum eight photographs per product.");
      return;
    }

    if (selected.length > availableSlots) {
      setMessage(
        `You can add only ${availableSlots} more photograph(s).`
      );
    }

    const accepted = selected
      .slice(0, availableSlots)
      .filter((file) => {
        if (!ACCEPTED_TYPES.includes(file.type)) {
          setMessage(
            `${file.name}: Use JPEG, PNG or WebP format.`
          );
          return false;
        }

        if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
          setMessage(
            `${file.name}: Maximum image size is 5 MB.`
          );
          return false;
        }

        return true;
      });

    const newItems = accepted.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    if (newItems.length) {
      commit([...items, ...newItems]);
    }
  }

  function removeImage(id: string) {
    commit(items.filter((item) => item.id !== id));

    if (editingId === id) {
      setEditingId(null);
    }
  }

  function makePrimary(id: string) {
    const selected = items.find((item) => item.id === id);

    if (!selected) return;

    commit([
      selected,
      ...items.filter((item) => item.id !== id),
    ]);
  }

  function openCropper(id: string) {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setAspect(4 / 5);
    setCroppedArea(null);
    setEditingId(id);
    setMessage("");
  }

  async function applyCrop() {
    const item = items.find(
      (photo) => photo.id === editingId
    );

    if (!item || !croppedArea) {
      setMessage("Adjust the crop area before saving.");
      return;
    }

    setSavingCrop(true);

    try {
      const croppedFile = await createCroppedFile(
        item.previewUrl,
        croppedArea,
        item.file
      );

      const updated: PhotoItem = {
        ...item,
        file: croppedFile,
        previewUrl: URL.createObjectURL(croppedFile),
      };

      commit(
        items.map((photo) =>
          photo.id === editingId ? updated : photo
        )
      );

      setEditingId(null);
      setMessage("Cropped photograph updated successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to crop photograph."
      );
    } finally {
      setSavingCrop(false);
    }
  }

  const editingItem = items.find(
    (item) => item.id === editingId
  );

  return (
    <section className="border border-[#e5e3dd] bg-white p-6 sm:p-8">

      <div>
        <h2 className="font-editorial text-3xl">
          Product photography
        </h2>

        <p className="mt-2 text-xs leading-6 text-[#888]">
          Upload or capture product photographs.
          Preview and crop before publishing.
          JPEG, PNG and WebP · Maximum 5 MB per image.
        </p>
      </div>

      {/* Hidden file inputs */}
      <input
        ref={uploadInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(event) => {
          addFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => {
          addFiles(event.target.files);
          event.target.value = "";
        }}
      />

      {/* Upload actions */}
      <div className="mt-7 grid gap-3 sm:grid-cols-2">

        <button
          type="button"
          onClick={() => uploadInput.current?.click()}
          disabled={items.length >= MAX_IMAGES}
          className="flex min-h-24 flex-col items-center justify-center gap-3 border border-dashed border-[#bbb5a8] p-5 text-center transition-colors hover:border-black disabled:opacity-40"
        >
          <Upload size={23} strokeWidth={1.4} />

          <span className="text-xs font-medium tracking-widest">
            UPLOAD PHOTOGRAPHS
          </span>

          <span className="text-[10px] text-[#999]">
            Select from your device
          </span>
        </button>

        <button
          type="button"
          onClick={() => cameraInput.current?.click()}
          disabled={items.length >= MAX_IMAGES}
          className="flex min-h-24 flex-col items-center justify-center gap-3 border border-dashed border-[#bbb5a8] p-5 text-center transition-colors hover:border-black disabled:opacity-40"
        >
          <Camera size={23} strokeWidth={1.4} />

          <span className="text-xs font-medium tracking-widest">
            CAPTURE WITH CAMERA
          </span>

          <span className="text-[10px] text-[#999]">
            Use your device camera
          </span>
        </button>

      </div>

      {/* Selected images */}
      <div className="mt-8">

        <div className="mb-4 flex items-center justify-between">
          <p className="text-[10px] tracking-[0.2em] text-[#777]">
            IMAGE PREVIEW
          </p>

          <p className="text-[10px] text-[#999]">
            {items.length} / {MAX_IMAGES} images
          </p>
        </div>

        {items.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center bg-[#f5f4f0] text-center">
            <ImagePlus size={30} className="text-[#aaa]" />

            <p className="mt-4 text-sm text-[#777]">
              No photographs selected yet.
            </p>

            <p className="mt-2 text-[10px] text-[#aaa]">
              Your selected images will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">

            {items.map((item, index) => (
              <div
                key={item.id}
                className="overflow-hidden border border-[#e5e3dd] bg-[#f7f6f2]"
              >

                <div
                  role="img"
                  aria-label={`Preview of ${item.file.name}`}
                  className="relative aspect-[4/5] bg-cover bg-center"
                  style={{
                    backgroundImage: `url("${item.previewUrl}")`,
                  }}
                >

                  {index === 0 && (
                    <span className="absolute left-2 top-2 bg-black px-2 py-2 text-[8px] tracking-widest text-white">
                      PRIMARY
                    </span>
                  )}

                </div>

                <div className="p-3">

                  <p className="truncate text-[10px] font-medium">
                    {item.file.name}
                  </p>

                  <p className="mt-1 text-[9px] text-[#999]">
                    {(item.file.size / 1024 / 1024).toFixed(2)} MB
                  </p>

                  <button
                    type="button"
                    onClick={() => openCropper(item.id)}
                    className="mt-3 flex w-full items-center justify-center gap-2 border border-black py-2 text-[9px] tracking-widest hover:bg-black hover:text-white"
                  >
                    <Crop size={13} />
                    CROP IMAGE
                  </button>

                  <div className="mt-2 grid grid-cols-2 gap-2">

                    {index !== 0 && (
                      <button
                        type="button"
                        onClick={() => makePrimary(item.id)}
                        className="flex items-center justify-center gap-1 bg-[#ebe7dc] py-2 text-[9px] hover:bg-[#ded7c5]"
                        aria-label={`Make ${item.file.name} primary`}
                      >
                        <Star size={12} />
                        PRIMARY
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => removeImage(item.id)}
                      className="flex items-center justify-center gap-1 bg-red-50 py-2 text-[9px] text-red-700 hover:bg-red-100"
                      aria-label={`Remove ${item.file.name}`}
                    >
                      <Trash2 size={12} />
                      REMOVE
                    </button>

                  </div>

                </div>
              </div>
            ))}

          </div>
        )}

      </div>

      {message && (
        <p
          role="status"
          className="mt-5 border border-[#e5e3dd] bg-[#f8f7f3] p-3 text-xs text-[#666]"
        >
          {message}
        </p>
      )}

      <p className="mt-5 text-[10px] leading-6 text-[#999]">
        The first photograph is used as the main product image.
        You can change the primary image at any time.
        Photographs are uploaded to Supabase when you save the product.
      </p>

      {/* Image crop modal */}
      {editingItem && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 p-3 sm:p-6">

          <div className="w-full max-w-3xl overflow-hidden bg-[#f8f8f6]">

            <div className="flex items-center justify-between border-b border-[#e5e3dd] p-5">

              <div>
                <h3 className="font-editorial text-2xl">
                  Crop photograph
                </h3>

                <p className="mt-1 text-[10px] text-[#888]">
                  Drag to reposition and zoom to adjust.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setEditingId(null)}
                aria-label="Close image cropper"
                className="flex h-9 w-9 items-center justify-center hover:bg-[#eae8e2]"
              >
                <X size={19} />
              </button>

            </div>

            <div className="relative h-[48vh] min-h-[300px] max-h-[520px] bg-[#151515]">

              <Cropper
                image={editingItem.previewUrl}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                minZoom={1}
                maxZoom={4}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, area) =>
                  setCroppedArea(area)
                }
                objectFit="contain"
                restrictPosition
                showGrid
              />

            </div>

            <div className="p-5 sm:p-7">

              <div className="mb-6 flex flex-wrap items-center gap-3">

                <label className="text-[10px] tracking-widest">
                  IMAGE RATIO
                </label>

                <select
                  value={aspect}
                  onChange={(event) => {
                    setAspect(Number(event.target.value));
                  }}
                  className="border border-[#dedbd5] bg-white px-3 py-2 text-xs"
                >
                  <option value="0.8">Portrait (4:5)</option>
                  <option value="0.75">Portrait (3:4)</option>
                  <option value="1">Square (1:1)</option>
                  <option value="1.5">Landscape (3:2)</option>
                  <option value="1.7777778">Wide (16:9)</option>
                </select>

              </div>

              <div className="flex items-center gap-4">

                <ZoomIn size={18} />

                <input
                  type="range"
                  min="1"
                  max="4"
                  step="0.05"
                  value={zoom}
                  onChange={(event) =>
                    setZoom(Number(event.target.value))
                  }
                  className="w-full accent-black"
                  aria-label="Image zoom"
                />

                <span className="w-12 text-right text-xs tabular-nums">
                  {zoom.toFixed(1)}x
                </span>

              </div>

              <div className="mt-7 flex flex-wrap justify-end gap-3">

                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="border border-black px-6 py-3 text-[10px] tracking-widest"
                >
                  CANCEL
                </button>

                <button
                  type="button"
                  disabled={savingCrop || !croppedArea}
                  onClick={applyCrop}
                  className="bg-black px-7 py-3 text-[10px] tracking-widest text-white hover:bg-[#333] disabled:opacity-50"
                >
                  {savingCrop ? "CROPPING..." : "APPLY CROP"}
                </button>

              </div>

            </div>

          </div>
        </div>
      )}

    </section>
  );
}
