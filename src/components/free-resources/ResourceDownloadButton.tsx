"use client";

import { useState } from "react";
import { ArrowDownToLine, LoaderCircle } from "lucide-react";
import styles from "./ResourceDownloadButton.module.css";

export default function ResourceDownloadButton({
  resourceId,
  title,
  className,
  onDownloaded,
}: {
  resourceId: string;
  title: string;
  className?: string;
  onDownloaded?: (count: number) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const download = async () => {
    if (pending) return;
    setPending(true);
    setError("");
    let writable: FileSystemWritableFileStream | null = null;

    try {
      const savePicker = window.showSaveFilePicker;
      const fileHandle = savePicker
        ? await savePicker({ suggestedName: title.replace(/[\\/:*?"<>|]/g, "-") })
        : null;
      if (fileHandle) writable = await fileHandle.createWritable();

      const eventKey = crypto.randomUUID();
      const response = await fetch(
        `/api/free-resources/${encodeURIComponent(resourceId)}/download?eventKey=${eventKey}`,
        { credentials: "same-origin", cache: "no-store" },
      );
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => null) as { error?: string } | null;
        throw new Error(body?.error || "The file could not be downloaded.");
      }

      const disposition = response.headers.get("content-disposition") || "";
      const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
      const fileName = encodedName ? decodeURIComponent(encodedName) : `${title}.pdf`;
      if (writable) {
        await response.body.pipeTo(writable);
        writable = null;
      } else {
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = fileName;
        anchor.click();
        URL.revokeObjectURL(objectUrl);
      }
      const count = Number(response.headers.get("x-resource-download-count"));
      if (Number.isFinite(count)) {
        onDownloaded?.(count);
        window.dispatchEvent(new CustomEvent("free-resource-download", {
          detail: { resourceId, downloadCount: count },
        }));
      }
    } catch (reason) {
      await writable?.abort().catch(() => undefined);
      if (reason instanceof Error && reason.name !== "AbortError") {
        setError(reason.message || "The file could not be downloaded.");
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <span className={styles.wrap}>
      <button
        type="button"
        className={`${className ?? ""} ${styles.button}`}
        onClick={() => void download()}
        disabled={pending}
        aria-busy={pending}
        aria-label={`${pending ? "Downloading" : "Download"} ${title}`}
      >
        {pending ? <LoaderCircle className={styles.spinner} size={17} aria-hidden="true" /> : <ArrowDownToLine size={17} aria-hidden="true" />}
        <span>{pending ? "Downloading…" : "Download"}</span>
      </button>
      {error && <span className={styles.error} role="alert">{error}</span>}
    </span>
  );
}
