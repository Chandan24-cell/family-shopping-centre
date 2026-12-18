"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  MapPin,
  Navigation,
} from "lucide-react";
import { storeConfig } from "@/config/store";

const address = storeConfig.location.streetAddress;
const coordinates = {
  latitude: 27.1380833,
  longitude: 85.0174167,
};
const googleMapsUrl = "https://maps.app.goo.gl/sCdr5ZxcwcnR5xbTA?g_st=aw";
const coordinatePair = `${coordinates.latitude},${coordinates.longitude}`;
const mapEmbedUrl = `https://www.google.com/maps?q=${coordinatePair}&z=17&output=embed`;
const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coordinatePair)}`;

export function LocationSection() {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

  return (
    <section
      aria-labelledby="store-location-title"
      className="bg-[#eae8e2] py-16 sm:py-20 lg:py-24"
    >
      <div className="container-main">
        <div className="mb-10 max-w-2xl sm:mb-12">
          <p className="mb-4 text-[10px] tracking-[0.35em] text-[#777]">
            FIND US IN JEETPUR SIMARA
          </p>
          <h2
            id="store-location-title"
            className="font-editorial text-4xl leading-tight sm:text-5xl md:text-6xl"
          >
            Visit Our Store
          </h2>
          <p className="mt-4 text-sm leading-7 text-[#666] sm:text-base">
            We&apos;d love to welcome you. Find our exact store location and visit us.
          </p>
        </div>

        <div className="grid items-stretch overflow-hidden rounded-xl border border-black/10 bg-[#f8f8f6] shadow-[0_24px_70px_-45px_rgba(0,0,0,0.45)] lg:grid-cols-[0.82fr_1.18fr]">
          <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
            <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-full bg-[#c7b99b]/30 text-[#5f543e]">
              <MapPin size={22} strokeWidth={1.6} aria-hidden="true" />
            </div>

            <p className="text-[9px] tracking-[0.28em] text-[#888]">
              FAMILY SHOPPING CENTRE
            </p>
            <h3 className="mt-3 font-editorial text-3xl leading-tight sm:text-4xl">
              A warm welcome awaits.
            </h3>
            <p className="mt-5 max-w-md text-sm leading-7 text-[#666]">
              {address}
            </p>
            <p className="mt-3 text-xs tracking-wide text-[#888]">
              {coordinates.latitude.toFixed(7)}, {coordinates.longitude.toFixed(7)}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="get-directions-button inline-flex min-h-12 items-center justify-center gap-3 px-5 py-3 text-[10px] font-semibold tracking-[0.16em] transition-[background-color,transform] duration-200"
              >
                <Navigation size={15} aria-hidden="true" />
                GET DIRECTIONS
              </a>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-3 border border-black/20 px-5 py-3 text-[10px] font-semibold tracking-[0.16em] transition-colors duration-200 hover:border-black hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                OPEN IN GOOGLE MAPS
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={copyAddress}
                className="inline-flex min-h-12 items-center justify-center gap-3 border border-black/20 px-5 py-3 text-[10px] font-semibold tracking-[0.16em] transition-colors duration-200 hover:border-black hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
              >
                {copyState === "copied" ? (
                  <Check size={15} aria-hidden="true" />
                ) : (
                  <Copy size={15} aria-hidden="true" />
                )}
                {copyState === "copied" ? "ADDRESS COPIED" : "COPY ADDRESS"}
              </button>
            </div>
            <p className="sr-only" aria-live="polite" role="status">
              {copyState === "copied"
                ? "Store address copied to clipboard."
                : copyState === "error"
                  ? "Could not copy address. Please select and copy it manually."
                  : ""}
            </p>
          </div>

          <div className="location-map-wrapper self-stretch overflow-hidden bg-[#e4e1da]">
            <iframe
              title="Google Maps showing Family Shopping Centre at its exact Jeetpur Simara location"
              src={mapEmbedUrl}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              className="location-map-frame"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
