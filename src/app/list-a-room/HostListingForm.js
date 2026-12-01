"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AMENITY_LABEL,
  AU_STATES,
  CUSTOM_AMENITY_PREFIX,
  DAY_LABEL,
  orderedDays,
  MAX_CUSTOM_AMENITY_CHARS,
  MIN_CUSTOM_AMENITY_CHARS,
  ROOM_TYPE_LABEL,
  amenityLabel,
  customAmenityError,
  customRoomTypeError,
  listingTitle,
  normalizeCustomAmenity,
  pricePerDayLabel,
  roomTypeLabel,
  visibleAmenities,
} from "@/lib/format";
import { captureListingLead, createRoomListing, getListingForEdit } from "./actions";
import {
  addressLineError,
  clampText,
  MAX_DESCRIPTION_CHARS,
  MAX_PRICE_PER_DAY_DOLLARS,
  MIN_DESCRIPTION_CHARS,
  dailyRateError,
  lettersRequiredError,
  normalizeNewlines,
  practiceDetailsError,
  textLength,
} from "@/lib/validate";
import FitImage from "@/components/FitImage";
import PhotoCropModal from "@/components/PhotoCropModal";
import AddressAutocomplete from "@/components/AddressAutocomplete";
import RoomGallery from "@/components/RoomGallery";
import { fileToDataUrl, ensurePhotoFile, compressImageFile } from "@/lib/cropImage";
import { ChevronLeft, ChevronRight, GripVertical } from "lucide-react";
import PulseOverlay from "@/components/PulseOverlay";
import { FadeIn } from "@/components/FadeIn";
import {
  LeaveListingModal,
  listingHasProgress,
  useLeaveListingGuard,
} from "@/components/LeaveListingGuard";

const STEPS = ["Practice", "Room", "Photos"];
const TOTAL_STEPS = 3;

function parseStepParam(value) {
  const step = Number(value);
  if (step === 2 || step === 3) return step;
  return 1;
}

function stepHref(pathname, step, editSlug = "", listingParams = {}) {
  const params = new URLSearchParams();
  if (step > 1) params.set("step", String(step));
  if (editSlug) params.set("edit", editSlug);
  if (listingParams.listedBy === "internal") {
    params.set("listed_by", "internal");
  }
  if (listingParams.key) params.set("key", listingParams.key);
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

const INITIAL = {
  practice_name: "",
  contact_email: "",
  phone: "",
  website_url: "",
  title: "",
  address_line: "",
  suburb: "",
  state: "VIC",
  room_type: "talk_therapy",
  room_type_other: "",
  price_per_day: "",
  available_days: [],
  amenities: [],
  amenities_other: "",
  description: "",
};

function FieldLabel({ label, required, optional }) {
  return (
    <span className="mb-2 flex flex-wrap items-center gap-2">
      <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
        {label}
      </span>
      {required ? (
        <span className="rounded-full bg-teal-900/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-900">
          Required
        </span>
      ) : null}
      {optional ? (
        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
          Optional
        </span>
      ) : null}
    </span>
  );
}

function Field({ label, required, optional, children }) {
  return (
    <label className="block">
      <FieldLabel label={label} required={required} optional={optional} />
      {children}
    </label>
  );
}

function CardSection({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      {title ? (
        <div className="mb-5">
          <h2 className="text-base font-bold tracking-tight text-stone-900">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm leading-relaxed text-stone-500">{description}</p>
          ) : null}
        </div>
      ) : null}
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function FormError({ message }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
    >
      {message}
    </p>
  );
}

const MAX_PHOTOS = 8;
const MAX_PHOTO_BYTES = 6 * 1024 * 1024;
const MIN_PHOTO_WIDTH = 800;
const MIN_PHOTO_HEIGHT = 500;
const PHOTO_REQUIRED_ERROR = "Upload at least one photo.";

const inputClass =
  "w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm font-medium text-stone-900 placeholder-stone-400 outline-none transition focus:border-teal-800 focus:bg-white focus:ring-2 focus:ring-teal-900/10";

const selectClass = `${inputClass} cursor-pointer`;

const choiceCardClass = (selected) =>
  `cursor-pointer rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${
    selected
      ? "border-teal-900 bg-teal-900/5 text-teal-950 shadow-sm"
      : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50"
  }`;

function isNextRedirectError(error) {
  const digest = String(error?.digest || "");
  return digest === "NEXT_REDIRECT" || digest.startsWith("NEXT_REDIRECT");
}

function actionErrorMessage(state) {
  if (!state || typeof state !== "object") return "";
  return typeof state.error === "string" ? state.error : "";
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function validateImageDimensions(file) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      if (img.width < MIN_PHOTO_WIDTH || img.height < MIN_PHOTO_HEIGHT) {
        resolve({
          valid: false,
          error: `"${file.name}" is too low resolution (${img.width}×${img.height}px). Photos must be at least ${MIN_PHOTO_WIDTH}×${MIN_PHOTO_HEIGHT}px.`,
        });
      } else {
        resolve({ valid: true });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({
        valid: false,
        error: `Could not read image "${file.name}".`,
      });
    };
    img.src = url;
  });
}

function createPhotoId() {
  return `photo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function reorderPhotos(list, indexToPromote) {
  if (indexToPromote === 0) return list;
  const target = list[indexToPromote];
  return [target, ...list.filter((_, i) => i !== indexToPromote)];
}

function movePhotoInList(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
    return list;
  }
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function previewAmenityItems(amenities, amenitiesOther) {
  const items = [...amenities];
  const custom = normalizeCustomAmenity(amenitiesOther);
  if (items.includes("other") && custom) {
    items.push(`${CUSTOM_AMENITY_PREFIX}${custom}`);
  }
  return visibleAmenities(items);
}

export default function HostListingForm({ embedded = false }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [values, setValues] = useState(INITIAL);
  const [gallery, setGallery] = useState([]);
  const [editingIndex, setEditingIndex] = useState(null);
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);
  const [stepError, setStepError] = useState("");
  const [hideActionError, setHideActionError] = useState(false);
  const [stepBlockedMessage, setStepBlockedMessage] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [state, setState] = useState(null);
  const [saving, setSaving] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [editReady, setEditReady] = useState(!searchParams.get("edit"));
  const [editMissing, setEditMissing] = useState(false);
  const fileInputRef = useRef(null);
  const formRef = useRef(null);
  const allowLeaveRef = useRef(false);
  const editSlug = searchParams.get("edit") || "";
  const listedByParam = searchParams.get("listed_by") || "";
  const listingKeyParam = searchParams.get("key") || "";
  const listingParams = {
    listedBy: listedByParam,
    key: listingKeyParam,
  };
  const photos = gallery
    .filter((item) => item.kind === "file")
    .map((item) => item.file);
  const previewUrls = gallery.map((item) => item.src);

  function syncPhotosToInput(nextPhotos) {
    if (!fileInputRef.current || typeof DataTransfer === "undefined") return;
    const transfer = new DataTransfer();
    nextPhotos.forEach((item) => {
      const file = ensurePhotoFile(item);
      if (file) transfer.items.add(file);
    });
    fileInputRef.current.files = transfer.files;
  }

  useEffect(() => {
    syncPhotosToInput(photos);
  }, [photos]);

  useEffect(() => {
    if (!editSlug) {
      setEditReady(true);
      setEditMissing(false);
      return undefined;
    }

    let cancelled = false;
    setEditReady(false);
    setEditMissing(false);

    getListingForEdit(editSlug)
      .then((listing) => {
        if (cancelled) return;
        if (!listing) {
          setEditMissing(true);
          setEditReady(true);
          return;
        }
        setValues({
          ...listing.values,
          description: normalizeNewlines(listing.values.description ?? ""),
        });
        setGallery(
          (listing.imageUrls || []).map((src) => ({
            id: createPhotoId(),
            kind: "url",
            src,
          })),
        );
        setEditReady(true);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("getListingForEdit:", error);
        setEditMissing(true);
        setEditReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [editSlug]);

  function update(name, value) {
    setStepError("");
    setHideActionError(true);
    setValues((current) => ({ ...current, [name]: value }));
  }

  function toggleList(name, key) {
    setStepError("");
    setHideActionError(true);
    setValues((current) => {
      const list = current[name];
      return {
        ...current,
        [name]: list.includes(key)
          ? list.filter((item) => item !== key)
          : [...list, key],
      };
    });
  }

  async function addFiles(fileList) {
    const rawIncoming = Array.from(fileList || []).filter((file) =>
      file.type.startsWith("image/"),
    );

    if (rawIncoming.length === 0 && (fileList?.length ?? 0) > 0) {
      setPhotoError("Only image files are accepted.");
      syncPhotosToInput(photos);
      return;
    }

    const sizeValid = rawIncoming.filter((file) => file.size <= MAX_PHOTO_BYTES);
    if (sizeValid.length < rawIncoming.length) {
      setPhotoError("Each photo must be 6MB or smaller.");
      syncPhotosToInput(photos);
      return;
    }

    const checkedFiles = [];
    for (const file of sizeValid) {
      const result = await validateImageDimensions(file);
      if (!result.valid) {
        setPhotoError(result.error);
        syncPhotosToInput(photos);
        return;
      }
      checkedFiles.push(file);
    }

    setPhotoError("");
    const remaining = MAX_PHOTOS - gallery.length;
    const accepted = checkedFiles.slice(0, remaining);
    if (accepted.length > 0) setStepError("");
    const urls = await Promise.all(accepted.map((file) => fileToDataUrl(file)));
    const compressed = [];
    for (let index = 0; index < accepted.length; index += 1) {
      try {
        compressed.push(await compressImageFile(accepted[index]));
      } catch (error) {
        console.error("compressImageFile:", error);
        compressed.push(accepted[index]);
      }
    }
    setGallery((current) => [
      ...current,
      ...compressed.map((file, index) => ({
        id: createPhotoId(),
        kind: "file",
        file,
        original: file,
        src: urls[index],
      })),
    ]);
  }

  function makeCoverPhoto(indexToPromote) {
    setGallery((current) => reorderPhotos(current, indexToPromote));
  }

  function movePhoto(from, to) {
    setGallery((current) => movePhotoInList(current, from, to));
  }

  function removePhoto(index) {
    setGallery((current) => current.filter((_, i) => i !== index));
  }

  function validateStep(currentStep) {
    if (currentStep === 1) {
      return practiceDetailsError({
        practiceName: values.practice_name,
        contactEmail: values.contact_email,
        phone: values.phone,
        websiteUrl: values.website_url,
      });
    }
    if (currentStep === 2) {
      if (!values.title.trim() || values.title.trim().length < 8) {
        return "Room title must be at least 8 characters long.";
      }
      const titleLettersError = lettersRequiredError(values.title, "Room title");
      if (titleLettersError) return titleLettersError;
      const streetError = addressLineError(values.address_line);
      if (streetError) return streetError;
      if (!values.suburb.trim()) {
        return "Suburb is required.";
      }
      const rateError = dailyRateError(values.price_per_day);
      if (rateError) return rateError;
      if (values.available_days.length === 0) {
        return "Select at least one available day.";
      }
      const roomTypeError = customRoomTypeError(values.room_type_other, {
        required: values.room_type === "other",
      });
      if (roomTypeError) return roomTypeError;
      const otherError = customAmenityError(values.amenities_other, {
        required: values.amenities.includes("other"),
      });
      if (otherError) return otherError;
      const description = normalizeNewlines(values.description).trim();
      if (!description || description.length < MIN_DESCRIPTION_CHARS) {
        return `Description must be at least ${MIN_DESCRIPTION_CHARS} characters long.`;
      }
      const descriptionLettersError = lettersRequiredError(
        description,
        "Description",
      );
      if (descriptionLettersError) return descriptionLettersError;
      if (description.length > MAX_DESCRIPTION_CHARS) {
        return `Description must be ${MAX_DESCRIPTION_CHARS} characters or fewer.`;
      }
    }
    if (currentStep === 3) {
      if (gallery.length === 0) {
        return PHOTO_REQUIRED_ERROR;
      }
    }
    return "";
  }

  const requestedStep = parseStepParam(searchParams.get("step"));
  const maxAllowedStep = validateStep(1)
    ? 1
    : validateStep(2)
      ? 2
      : TOTAL_STEPS;
  const step = Math.min(requestedStep, maxAllowedStep);

  useEffect(() => {
    if (requestedStep === step) return;
    router.replace(stepHref(pathname, step, editSlug, listingParams), {
      scroll: false,
    });
  }, [
    editSlug,
    listingKeyParam,
    listedByParam,
    pathname,
    requestedStep,
    router,
    step,
  ]);

  const prevStepRef = useRef(step);
  useEffect(() => {
    if (prevStepRef.current === step) return;
    prevStepRef.current = step;
    setStepError("");
    scrollToTop();
  }, [step]);

  async function goNext() {
    if (advancing || saving) return;
    const error = validateStep(step);
    if (error) {
      setStepError(error);
      return;
    }
    setStepError("");

    if (step === 1 || step === 2) {
      setAdvancing(true);
      const leadData = new FormData();
      leadData.set("practice_name", values.practice_name);
      leadData.set("contact_email", values.contact_email);
      leadData.set("phone", values.phone);
      leadData.set("website_url", values.website_url);
      leadData.set("last_step", String(Math.min(TOTAL_STEPS, step + 1)));
      leadData.set("company", formRef.current?.elements?.company?.value ?? "");
      try {
        await captureListingLead(leadData);
      } catch (leadError) {
        console.error("captureListingLead:", leadError);
      } finally {
        setAdvancing(false);
      }
    }

    router.push(
      stepHref(
        pathname,
        Math.min(TOTAL_STEPS, step + 1),
        editSlug,
        listingParams,
      ),
      {
        scroll: false,
      },
    );
  }

  function goBack() {
    if (step <= 1) return;
    setStepError("");
    router.back();
  }

  function goToStep(target) {
    if (target === step || target < 1 || target > TOTAL_STEPS) return;

    for (let earlier = 1; earlier < target; earlier += 1) {
      if (validateStep(earlier)) {
        setStepBlockedMessage(
          `Please complete the ${STEPS[earlier - 1]} details first.`,
        );
        return;
      }
    }

    setStepError("");
    setStepBlockedMessage("");
    router.push(stepHref(pathname, target, editSlug, listingParams), {
      scroll: false,
    });
  }

  async function handleSaveSubmit(event) {
    event.preventDefault();
    if (saving || advancing) return;
    if (step < TOTAL_STEPS) {
      goNext();
      return;
    }

    const error = validateStep(3);
    if (error) {
      setStepError(error);
      return;
    }

    setStepError("");
    setHideActionError(false);
    setSaving(true);
    allowLeaveRef.current = true;

    try {
      const result = await createRoomListing(
        null,
        new FormData(event.currentTarget),
      );
      if (result?.error) {
        setState({ error: result.error });
        setSaving(false);
        allowLeaveRef.current = false;
      }
    } catch (submitError) {
      if (isNextRedirectError(submitError)) throw submitError;
      console.error("createRoomListing:", submitError);
      setState({
        error:
          "Could not save this listing. If your photos are large, try fewer or smaller files, then try again.",
      });
      setSaving(false);
      allowLeaveRef.current = false;
    }
  }

  useEffect(() => {
    if (!stepBlockedMessage) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") setStepBlockedMessage("");
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [stepBlockedMessage]);

  const DESCRIPTION_LIMIT_ERROR = `Description must be ${MAX_DESCRIPTION_CHARS} characters or fewer.`;
  const descriptionOverLimit =
    normalizeNewlines(values.description).trim().length >
    MAX_DESCRIPTION_CHARS;
  const actionError = hideActionError ? "" : actionErrorMessage(state);
  const shownStepError =
    stepError === DESCRIPTION_LIMIT_ERROR && !descriptionOverLimit
      ? ""
      : stepError;
  const shownActionError =
    actionError === DESCRIPTION_LIMIT_ERROR && !descriptionOverLimit
      ? ""
      : actionError;
  const reviewAmenities = previewAmenityItems(
    values.amenities,
    values.amenities_other,
  );
  const hasProgress = listingHasProgress(values, photos, step);

  useEffect(() => {
    if (saving) allowLeaveRef.current = true;
  }, [saving]);

  useEffect(() => {
    if (state?.error) {
      setSaving(false);
      setHideActionError(false);
    }
  }, [state]);

  const leaveGuard = useLeaveListingGuard({
    active: hasProgress && !saving && editReady,
    allowLeaveRef,
  });

  const progressPct = Math.round((step / TOTAL_STEPS) * 100);

  if (!editReady) {
    return (
      <p className="py-12 text-center text-sm text-stone-500">Loading listing…</p>
    );
  }

  if (editMissing) {
    return (
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="font-sans text-4xl font-black tracking-tight text-stone-900 sm:text-5xl">
          Listing not found
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-stone-600">
          This draft may already be published, or the preview link is invalid.
        </p>
        <a
          href="/list-a-room"
          className="mt-8 inline-block rounded-full bg-teal-900 px-5 py-2.5 text-sm font-semibold text-white"
        >
          List a Room
        </a>
      </div>
    );
  }

  return (
    <>
      {embedded ? null : (
        <div className="mx-auto max-w-4xl text-center">
          <FadeIn>
            <span className="inline-block rounded-full bg-stone-200/60 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-stone-700">
              For clinic hosts
            </span>
          </FadeIn>
          <FadeIn delay={0.08}>
            <h1 className="mt-6 font-sans text-4xl font-black tracking-tight text-stone-900 sm:text-5xl sm:leading-[1.1]">
              {editSlug ? (
                <>
                  Edit <span className="text-teal-900">listing</span>
                </>
              ) : (
                <>
                  List a <span className="text-teal-900">Room</span>
                </>
              )}
            </h1>
          </FadeIn>
          <FadeIn delay={0.16}>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
              {editSlug
                ? "Update the details, then save to return to your private preview."
                : "Three short steps. You’ll get a private preview link before it appears in search."}
            </p>
          </FadeIn>
        </div>
      )}

      <FadeIn delay={embedded ? 0 : 0.1} className="mx-auto mt-10 max-w-3xl">
        <div className="scroll-mt-24">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.18em] text-stone-400">
            <span>
              Step {step} of {TOTAL_STEPS}
            </span>
            <span>{progressPct}%</span>
          </div>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-stone-200/80">
            <div
              className="h-full rounded-full bg-teal-900 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {STEPS.map((label, index) => {
              const n = index + 1;
              const active = step === n;
              const done = step > n;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => goToStep(n)}
                  aria-current={active ? "step" : undefined}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? "bg-teal-900 text-white"
                      : done
                        ? "bg-teal-900/10 text-teal-900 hover:bg-teal-900/15"
                        : "bg-stone-100 text-stone-400 hover:bg-stone-200/80 hover:text-stone-500"
                  }`}
                >
                  {n}. {label}
                </button>
              );
            })}
          </div>
        </div>

        <form
          ref={formRef}
          onSubmit={handleSaveSubmit}
          noValidate
          onKeyDown={(e) => {
            if (e.key === "Enter" && step < 3 && e.target.tagName === "INPUT") {
              e.preventDefault();
              goNext();
            }
          }}
          className="mt-10 space-y-8"
        >
          <input
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />
          {editSlug ? (
            <input type="hidden" name="edit_slug" value={editSlug} />
          ) : null}
          {listedByParam === "internal" && listingKeyParam ? (
            <>
              <input type="hidden" name="listed_by" value="internal" />
              <input
                type="hidden"
                name="listing_internal_key"
                value={listingKeyParam}
              />
            </>
          ) : null}
          {gallery.map((item, index) => (
            <input
              key={`slot-${item.src}-${index}`}
              type="hidden"
              name="image_slots"
              value={item.kind === "url" ? item.src : "__new__"}
            />
          ))}

          <div className={step === 1 ? "space-y-6" : "hidden"}>
            <CardSection
              title="Practice details"
              description="How practitioners can reach you about this listing."
            >
              <Field label="Practice name" required>
                <input
                  name="practice_name"
                  value={values.practice_name}
                  onChange={(e) => update("practice_name", e.target.value)}
                  className={inputClass}
                  placeholder="Richmond Wellness Collective"
                />
                <span className="mt-1.5 block text-xs text-stone-400">
                  At least 4 characters, including letters.
                </span>
              </Field>
              <Field label="Contact email" required>
                <input
                  type="email"
                  name="contact_email"
                  value={values.contact_email}
                  onChange={(e) => update("contact_email", e.target.value)}
                  className={inputClass}
                  placeholder="hello@clinic.com.au"
                />
                <span className="mt-1.5 block text-xs text-stone-400">
                  We may follow up if you start a listing and don’t finish.
                </span>
              </Field>
              <Field label="Phone number" optional>
                <input
                  name="phone"
                  inputMode="tel"
                  autoComplete="tel"
                  value={values.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  className={inputClass}
                  placeholder="03 9000 0000"
                />
                <span className="mt-1.5 block text-xs text-stone-400">
                  10 digits, starting with 02, 03, 04, 07, 08 or 1300. Leave blank if you prefer email.
                </span>
              </Field>
              <Field label="Website" optional>
                <input
                  name="website_url"
                  inputMode="url"
                  autoComplete="url"
                  value={values.website_url}
                  onChange={(e) => update("website_url", e.target.value)}
                  className={inputClass}
                  placeholder="https://clinic.com.au"
                />
                <span className="mt-1.5 block text-xs text-stone-400">
                  Leave blank if you do not have a website.
                </span>
              </Field>
            </CardSection>
          </div>

          <div className={step === 2 ? "space-y-6" : "hidden"}>
            <input type="hidden" name="room_type" value={values.room_type} />
            {values.available_days.map((day) => (
              <input
                key={`day-${day}`}
                type="hidden"
                name="available_days"
                value={day}
              />
            ))}
            {values.amenities.map((item) => (
              <input
                key={`amenity-${item}`}
                type="hidden"
                name="amenities"
                value={item}
              />
            ))}

            <CardSection
              title="Space basics"
              description="Give practitioners a clear first impression of the room."
            >
              <Field label="Room title" required>
                <input
                  name="title"
                  value={values.title}
                  onChange={(e) => update("title", e.target.value)}
                  onBlur={(e) => update("title", listingTitle(e.target.value))}
                  className={inputClass}
                  placeholder="Acoustic psychotherapy suite"
                  minLength={8}
                />
                <span className="mt-1.5 block text-xs text-stone-400">
                  At least 8 characters, including letters ({values.title.length}
                  /8).
                </span>
              </Field>
              <div>
                <FieldLabel label="Room type" />
                <div className="grid gap-2 sm:grid-cols-2">
                  {Object.entries(ROOM_TYPE_LABEL).map(([key, label]) => {
                    const selected = values.room_type === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => update("room_type", key)}
                        aria-pressed={selected}
                        className={choiceCardClass(selected)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                {values.room_type === "other" ? (
                  <div className="mt-5">
                    <Field label="Custom room type" required>
                      <input
                        id="room_type_other"
                        type="text"
                        name="room_type_other"
                        value={values.room_type_other}
                        onChange={(e) => update("room_type_other", e.target.value)}
                        className={inputClass}
                        placeholder="e.g. Hydrotherapy suite, Group workshop space"
                        minLength={MIN_CUSTOM_AMENITY_CHARS}
                        maxLength={MAX_CUSTOM_AMENITY_CHARS}
                        required
                      />
                      <div className="mt-1.5 flex items-center justify-between text-xs text-stone-400">
                        <span>
                          {MIN_CUSTOM_AMENITY_CHARS}–{MAX_CUSTOM_AMENITY_CHARS}{" "}
                          characters.
                        </span>
                        <span
                          className={
                            values.room_type_other.length >
                            MAX_CUSTOM_AMENITY_CHARS - 10
                              ? "font-semibold text-amber-700"
                              : ""
                          }
                        >
                          {values.room_type_other.length}/{MAX_CUSTOM_AMENITY_CHARS}
                        </span>
                      </div>
                    </Field>
                  </div>
                ) : null}
              </div>
            </CardSection>

            <CardSection
              title="Location"
              description="Help practitioners find the clinic in search."
            >
              <Field label="Address" required>
                <AddressAutocomplete
                  name="address_line"
                  value={values.address_line}
                  onChange={(address) => update("address_line", address)}
                  onResolved={({ addressLine, suburb, state }) => {
                    setValues((current) => ({
                      ...current,
                      address_line: addressLine || current.address_line,
                      suburb: suburb || current.suburb,
                      state: AU_STATES.includes(state) ? state : current.state,
                    }));
                  }}
                  className={inputClass}
                  placeholder="12 Bridge Road"
                />
                <span className="mt-1.5 block text-xs text-stone-400">
                  Start typing an Australian address and pick a suggestion, or
                  type it yourself.
                </span>
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Suburb" required>
                  <input
                    name="suburb"
                    value={values.suburb}
                    onChange={(e) => update("suburb", e.target.value)}
                    className={inputClass}
                    placeholder="Richmond"
                  />
                </Field>
                <Field label="State">
                  <select
                    name="state"
                    value={values.state}
                    onChange={(e) => update("state", e.target.value)}
                    className={selectClass}
                  >
                    {AU_STATES.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            </CardSection>

            <CardSection
              title="Sessional rate & availability"
              description="Daily hire rate and the days this room can be booked."
            >
              <Field label="Daily rate (AUD)" required>
                <input
                  type="number"
                  min="1"
                  max={MAX_PRICE_PER_DAY_DOLLARS}
                  step="1"
                  name="price_per_day"
                  value={values.price_per_day}
                  onChange={(e) => update("price_per_day", e.target.value)}
                  className={inputClass}
                  placeholder="130"
                />
                <span className="mt-1.5 block text-xs text-stone-400">
                  Whole dollars, up to $2,000 / day.
                </span>
              </Field>
              <div>
                <FieldLabel label="Available days" required />
                <div className="flex flex-wrap gap-2">
                  {Object.entries(DAY_LABEL).map(([key, label]) => {
                    const selected = values.available_days.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleList("available_days", key)}
                        aria-pressed={selected}
                        className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition ${
                          selected
                            ? "border-teal-900 bg-teal-900 text-white"
                            : "border-stone-200 bg-stone-50/50 text-stone-600 hover:border-stone-300 hover:bg-white"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardSection>

            <CardSection
              title="Features & description"
              description="Amenities and a short write-up of how the space feels to work in."
            >
              <div>
                <FieldLabel label="Amenities" optional />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {Object.entries(AMENITY_LABEL).map(([key, label]) => {
                    const selected = values.amenities.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleList("amenities", key)}
                        aria-pressed={selected}
                        className={choiceCardClass(selected)}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {values.amenities.includes("other") ? (
                <Field label="Custom amenity" required>
                  <input
                    id="amenities_other"
                    type="text"
                    name="amenities_other"
                    value={values.amenities_other}
                    onChange={(e) => update("amenities_other", e.target.value)}
                    className={inputClass}
                    placeholder="e.g. Pilates reformer, Podiatry drill, Hydrotherapy bath"
                    minLength={MIN_CUSTOM_AMENITY_CHARS}
                    maxLength={MAX_CUSTOM_AMENITY_CHARS}
                    required
                  />
                  <div className="mt-1.5 flex items-center justify-between text-xs text-stone-400">
                    <span>
                      {MIN_CUSTOM_AMENITY_CHARS}–{MAX_CUSTOM_AMENITY_CHARS}{" "}
                      characters.
                    </span>
                    <span
                      className={
                        values.amenities_other.length >
                        MAX_CUSTOM_AMENITY_CHARS - 10
                          ? "font-semibold text-amber-700"
                          : ""
                      }
                    >
                      {values.amenities_other.length}/{MAX_CUSTOM_AMENITY_CHARS}
                    </span>
                  </div>
                </Field>
              ) : null}

              <Field label="Description" required>
                <textarea
                  name="description"
                  rows={12}
                  value={values.description}
                  onChange={(e) =>
                    update(
                      "description",
                      clampText(e.target.value, MAX_DESCRIPTION_CHARS),
                    )
                  }
                  className={`${inputClass} min-h-[20rem] resize-y`}
                  placeholder="Natural light, acoustic treatment, shared waiting room, practitioner kitchenette..."
                  minLength={MIN_DESCRIPTION_CHARS}
                  maxLength={MAX_DESCRIPTION_CHARS}
                />
                <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-stone-400">
                  <span>
                    Describe light, acoustic treatment, parking, and shared
                    amenities. Include letters, not only numbers or symbols.
                  </span>
                  <span
                    className={
                      textLength(values.description) >
                      MAX_DESCRIPTION_CHARS - 100
                        ? "font-semibold text-amber-700"
                        : ""
                    }
                  >
                    {textLength(values.description)}/{MAX_DESCRIPTION_CHARS}
                  </span>
                </div>
              </Field>
            </CardSection>
          </div>

          <div className={step === 3 ? "space-y-6" : "hidden"}>
            <CardSection
              title="Photos"
              description="At least one landscape photo is required. First image becomes the listing cover."
            >
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`block cursor-pointer rounded-2xl border border-dashed bg-stone-50/50 px-4 py-10 text-center transition-colors hover:border-teal-800 hover:bg-white ${
                photoError
                  ? "border-red-300"
                  : "border-stone-300"
              }`}
            >
              <p className="text-sm font-semibold text-stone-800">
                Drag high-res photos here, or click to select files
              </p>
              <p className="mt-1 text-xs text-stone-500">
                At least one photo is required. Up to 8 landscape photos.
                Minimum resolution: <strong>800 × 500 px</strong> (6MB max).
              </p>
              <button
                type="button"
                className="mt-4 cursor-pointer rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
              >
                Browse files
              </button>
              <input
                ref={fileInputRef}
                type="file"
                name="photos"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />
            </div>

            {step === 3 && photoError ? <FormError message={photoError} /> : null}

            {previewUrls.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                    Listing photos ({previewUrls.length}/{MAX_PHOTOS})
                  </p>
                  <p className="text-xs text-stone-500">
                    Drag to rearrange.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {gallery.map((item, index) => (
                    <div
                      key={item.id || `${item.kind}-${item.src}-${index}`}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("text/plain", String(index));
                        setDragIndex(index);
                      }}
                      onDragOver={(event) => {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = "move";
                        if (overIndex !== index) setOverIndex(index);
                      }}
                      onDrop={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        const from = Number(
                          event.dataTransfer.getData("text/plain"),
                        );
                        movePhoto(
                          Number.isFinite(from) ? from : dragIndex,
                          index,
                        );
                        setDragIndex(null);
                        setOverIndex(null);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setOverIndex(null);
                      }}
                      className={`group relative cursor-grab overflow-hidden rounded-xl border bg-stone-100 active:cursor-grabbing ${
                        overIndex === index && dragIndex !== index
                          ? "border-teal-900 ring-2 ring-teal-900/30"
                          : "border-stone-200"
                      } ${dragIndex === index ? "opacity-50" : ""}`}
                    >
                      <div className="aspect-video w-full overflow-hidden bg-stone-100">
                        <FitImage
                          src={item.src}
                          alt=""
                          className="pointer-events-none h-full w-full"
                        />
                      </div>

                      {index === 0 ? (
                        <span className="absolute left-2 top-2 rounded-md bg-teal-900/90 px-2 py-0.5 text-[10px] font-bold text-white">
                          Hero Cover
                        </span>
                      ) : (
                        <button
                          type="button"
                          draggable={false}
                          onClick={(e) => {
                            e.stopPropagation();
                            makeCoverPhoto(index);
                          }}
                          className="absolute left-2 top-2 cursor-pointer rounded-md bg-stone-900/75 px-2 py-0.5 text-[10px] font-medium text-white hover:bg-teal-900"
                        >
                          Make Cover
                        </button>
                      )}

                      <div className="absolute right-2 top-2 flex items-center gap-1">
                        <button
                          type="button"
                          draggable={false}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingIndex(index);
                          }}
                          className="cursor-pointer rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-stone-700 hover:bg-white"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          draggable={false}
                          onClick={(e) => {
                            e.stopPropagation();
                            removePhoto(index);
                          }}
                          className="cursor-pointer rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-stone-700 hover:bg-white"
                        >
                          Remove
                        </button>
                      </div>

                      <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          draggable={false}
                          disabled={index === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            movePhoto(index, index - 1);
                          }}
                          className="cursor-pointer rounded-full bg-white/90 p-1 text-stone-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Move photo earlier"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-stone-900/75 px-2 py-0.5 text-[10px] font-medium text-white">
                          <GripVertical className="h-3 w-3" />
                          Drag
                        </span>
                        <button
                          type="button"
                          draggable={false}
                          disabled={index === gallery.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            movePhoto(index, index + 1);
                          }}
                          className="cursor-pointer rounded-full bg-white/90 p-1 text-stone-700 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Move photo later"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            </CardSection>

            <CardSection
              title="Review listing"
              description="This is how the public listing will look."
            >
              <div className="min-w-0">
              <RoomGallery
                images={previewUrls}
                title={listingTitle(values.title) || "Untitled room"}
                roomType={values.room_type}
              />

              <span className="mt-4 inline-block rounded-full bg-stone-200/70 px-3 py-1 text-xs font-semibold text-stone-700">
                {roomTypeLabel(values.room_type, values.room_type_other)}
              </span>
              <h2 className="mt-3 text-xl font-bold text-stone-900">
                {listingTitle(values.title) || "Untitled room"}
              </h2>
              <p className="mt-1 text-sm font-medium text-stone-500">
                {[values.address_line, values.suburb || "Suburb", values.state]
                  .filter(Boolean)
                  .join(", ")}{" "}
                · Hosted by {values.practice_name || "the clinic"}
              </p>

              <div className="mt-5 border-t border-stone-200 pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Daily rate
                </p>
                <p className="mt-1 text-lg font-bold text-stone-900">
                  {values.price_per_day
                    ? pricePerDayLabel(Number(values.price_per_day) * 100)
                    : "$— / day"}
                </p>
                <p className="text-xs text-stone-500">
                  Sessional hire · No long-term lease
                </p>
              </div>

              <div className="mt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Available days
                </p>
                {values.available_days.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {orderedDays(values.available_days).map((d) => (
                      <span
                        key={d}
                        className="rounded bg-stone-900 px-2 py-1 text-xs font-bold uppercase text-white"
                      >
                        {DAY_LABEL[d]}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-stone-500">No days selected</p>
                )}
              </div>

              <div className="mt-4 border-t border-stone-200 pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  Amenities & clinical specs
                </p>
                {reviewAmenities.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {reviewAmenities.map((item) => (
                      <span
                        key={item}
                        className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700"
                      >
                        ✓ {amenityLabel(item)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-stone-500">
                    No amenities listed
                  </p>
                )}
              </div>

              <div className="mt-4 border-t border-stone-200 pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-stone-400">
                  About the space
                </p>
                <p className="mt-2 min-w-0 whitespace-pre-wrap break-words text-sm leading-relaxed text-stone-600">
                  {values.description || "No description yet."}
                </p>
              </div>
              </div>
            </CardSection>
          </div>

          {(shownStepError || shownActionError) ? (
            <FormError message={shownStepError || shownActionError} />
          ) : null}

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 1 || saving || advancing}
              className="rounded-full cursor-pointer border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40"
            >
              Back
            </button>

            {step < 3 ? (
              <button
                key="continue"
                type="button"
                onClick={goNext}
                disabled={advancing || saving}
                className="rounded-full cursor-pointer bg-teal-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-950 disabled:opacity-60"
              >
                {advancing ? "Saving…" : "Continue"}
              </button>
            ) : (
              <button
                key="publish"
                type="submit"
                disabled={saving}
                className="rounded-full cursor-pointer bg-teal-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-950 disabled:opacity-60"
              >
                {saving
                  ? "Saving preview…"
                  : editSlug
                    ? "Save changes"
                    : "Save preview"}
              </button>
            )}
          </div>
        </form>
      </FadeIn>

      <LeaveListingModal
        open={Boolean(leaveGuard.pendingHref)}
        onStay={leaveGuard.stay}
        onLeave={leaveGuard.leave}
      />

      {stepBlockedMessage ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-stone-900/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="step-blocked-title"
          onClick={() => setStepBlockedMessage("")}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl shadow-stone-900/10"
            onClick={(event) => event.stopPropagation()}
          >
            <h2
              id="step-blocked-title"
              className="font-sans text-xl font-bold text-stone-900"
            >
              Finish this step first
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              {stepBlockedMessage}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setStepBlockedMessage("")}
                className="cursor-pointer rounded-full bg-stone-900 px-4 py-2 text-sm font-semibold text-white hover:bg-stone-800"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {editingIndex != null && gallery[editingIndex] ? (
        <PhotoCropModal
          file={
            gallery[editingIndex].original ||
            (gallery[editingIndex].originalSrc
              ? null
              : gallery[editingIndex].file) ||
            null
          }
          src={gallery[editingIndex].originalSrc || gallery[editingIndex].src}
          fileName={gallery[editingIndex].file?.name || "photo.jpg"}
          onClose={() => setEditingIndex(null)}
          onSave={(cropped) => {
            const current = gallery[editingIndex];
            const nextFile = ensurePhotoFile(
              cropped instanceof File ? cropped : cropped?.file,
              current?.file?.name || "photo.jpg",
            );
            const nextPreview =
              typeof cropped?.previewUrl === "string"
                ? cropped.previewUrl
                : current?.src;
            if (!nextFile) return;
            setGallery((items) =>
              items.map((item, i) =>
                i === editingIndex
                  ? {
                      ...current,
                      kind: "file",
                      file: nextFile,
                      original: current.original || current.file || null,
                      originalSrc: current.originalSrc || current.src,
                      src: nextPreview,
                    }
                  : item,
              ),
            );
            setEditingIndex(null);
          }}
        />
      ) : null}

      {saving ? (
        <PulseOverlay
          label={editSlug ? "Saving changes" : "Saving preview"}
        />
      ) : null}
    </>
  );
}
