"use client";

import React, { useEffect, useState } from "react";
import CloudQueueIcon from "@mui/icons-material/CloudQueue";
import RefreshIcon from "@mui/icons-material/Refresh";
import DeleteOutlineIcon from "@mui/icons-material/Delete";
import ConfirmModal from "@/components/ConfirmModal/ConfirmModal";
import styles from "./DriveStorage.module.css";

interface DriveQuota {
  limitBytes: number;
  usageBytes: number;
  availableBytes: number;
  driveBytes: number;
  trashBytes: number;
}

interface DriveImageItem {
  id: string;
  source?: "blog" | "category" | "course";
  driveFileId: string;
  imageUrl: string;
  altText: string | null;
  createdAt: string;
  uploadedAt?: string | null;
  fileName?: string | null;
  sizeBytes?: number;
  mimeType?: string | null;
  blog: { title: string; slug: string } | null;
  categoryName?: string | null;
  courseTitle?: string | null;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.floor(Math.log(bytes) / Math.log(1024));
  const val = bytes / Math.pow(1024, idx);
  return `${val.toFixed(2)} ${units[idx]}`;
}

export default function DriveStorage() {
  const [quota, setQuota] = useState<DriveQuota | null>(null);
  const [account, setAccount] = useState<{
    displayName?: string;
    emailAddress?: string;
  } | null>(null);
  const [images, setImages] = useState<DriveImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<DriveImageItem | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setDeletingId(confirmTarget.id);
    try {
      const res = await fetch("/api/admin/drive-storage", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: confirmTarget.id,
          driveFileId: confirmTarget.driveFileId,
          source: confirmTarget.source,
        }),
      });
      if (res.ok) {
        setConfirmTarget(null);
        await loadStorage();
      } else {
        const data = await res.json();
        setError(data.error || "Failed to delete image.");
      }
    } finally {
      setDeletingId(null);
    }
  };

  const loadStorage = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/drive-storage");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to load Drive storage.");
        return;
      }
      setQuota(data.quota);
      setAccount(data.account);
      setImages(data.images || []);
    } catch {
      setError("Network error while loading Google Drive storage.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStorage();
  }, []);

  const usedPercent =
    quota && quota.limitBytes > 0
      ? Math.min(100, Math.round((quota.usageBytes / quota.limitBytes) * 100))
      : 0;

  return (
    <section
      className={styles.section}
      aria-labelledby="drive-storage-heading"
    >
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <CloudQueueIcon className={styles.headerIcon} />
          <div>
            <h2 id="drive-storage-heading" className={styles.heading}>
              Google Drive Storage
            </h2>
            {account?.emailAddress && (
              <p className={styles.subText}>
                Connected: {account.displayName} ({account.emailAddress})
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={loadStorage}
          disabled={loading}
          className={styles.refreshBtn}
        >
          <RefreshIcon fontSize="small" />
          <span>{loading ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {error && <div className={styles.errorBox}>{error}</div>}

      {loading ? (
        <p className={styles.muted}>Loading Google Drive storage...</p>
      ) : quota ? (
        <>
          <div className={styles.progressCard}>
            <div className={styles.progressTop}>
              <span>
                <strong>{formatBytes(quota.usageBytes)}</strong> used of{" "}
                <strong>{formatBytes(quota.limitBytes)}</strong>
              </span>
              <span className={styles.percentBadge}>{usedPercent}% used</span>
            </div>
            <div className={styles.track}>
              <div
                className={styles.fill}
                style={{ width: `${usedPercent}%` }}
              />
            </div>
          </div>

          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <span>Total Storage</span>
              <strong>{formatBytes(quota.limitBytes)}</strong>
            </div>
            <div className={styles.statCard}>
              <span>Available Space</span>
              <strong>{formatBytes(quota.availableBytes)}</strong>
            </div>
            <div className={styles.statCard}>
              <span>Used in Drive</span>
              <strong>{formatBytes(quota.driveBytes)}</strong>
            </div>
            <div className={styles.statCard}>
              <span>In Trash</span>
              <strong>{formatBytes(quota.trashBytes)}</strong>
            </div>
          </div>

          <div className={styles.imagesSection}>
            <h3 className={styles.subHeading}>
              Uploaded Blog Images ({images.length})
            </h3>
            {images.length === 0 ? (
              <p className={styles.muted}>
                No images uploaded to Google Drive yet.
              </p>
            ) : (
              <div className={styles.imageGrid}>
                {images.map((img) => (
                  <div key={`${img.source || "blog"}-${img.id}`} className={styles.imageCard}>
                    <img
                      src={img.imageUrl}
                      alt={img.altText || "Drive image"}
                      className={styles.thumb}
                    />
                    <div className={styles.imageMeta}>
                      <span className={styles.imageTitle}>
                        {img.courseTitle
                          ? `Course: ${img.courseTitle}`
                          : img.categoryName
                            ? `Category: ${img.categoryName}`
                            : img.blog?.title || img.fileName || img.altText || "Drive Image"}
                      </span>
                      {img.fileName && (
                        <span className={styles.subText}>{img.fileName}</span>
                      )}
                      <span className={styles.subText}>
                        Size: {formatBytes(img.sizeBytes || 0)}
                        {img.mimeType ? ` • ${img.mimeType}` : ""}
                      </span>
                      <span className={styles.subText}>
                        Uploaded: {new Date(img.uploadedAt || img.createdAt).toLocaleString()}
                      </span>
                      <span className={styles.subText}>
                        ID: {img.driveFileId.slice(0, 12)}...
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmTarget(img)}
                        disabled={deletingId === img.id}
                        className={styles.deleteBtn}
                      >
                        <DeleteOutlineIcon fontSize="inherit" />
                        <span>
                          {deletingId === img.id ? "Deleting..." : "Delete"}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title="Delete Google Drive Image"
        message={`Are you sure you want to permanently delete "${
          confirmTarget?.fileName || confirmTarget?.altText || "this image"
        }" from Google Drive?`}
        loading={Boolean(deletingId)}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </section>
  );
}
