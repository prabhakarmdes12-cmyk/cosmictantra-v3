'use client';

import React, { useId, useRef, useState, DragEvent, KeyboardEvent, ReactNode } from 'react';
import styles from './FileUpload.module.css';

export interface ChitiFileUploadProps {
  id?: string;
  label?: ReactNode;
  hint?: ReactNode;
  accept?: string;
  multiple?: boolean;
  maxSizeBytes?: number;
  disabled?: boolean;
  files?: File[];
  onFilesChange?: (files: File[]) => void;
  errorMessage?: ReactNode;
  className?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const ChitiFileUpload: React.FC<ChitiFileUploadProps> = ({
  id,
  label,
  hint = 'Click or drag & drop files here',
  accept,
  multiple = false,
  maxSizeBytes,
  disabled = false,
  files,
  onFilesChange,
  errorMessage,
  className = '',
}) => {
  const generatedId = useId();
  const inputId = id || `chiti-upload-${generatedId}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [internalFiles, setInternalFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const selectedFiles = files ?? internalFiles;
  const activeError = errorMessage || localError;

  const commitFiles = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    const list = Array.from(incoming);
    if (maxSizeBytes) {
      const oversized = list.find((file) => file.size > maxSizeBytes);
      if (oversized) {
        setLocalError(`"${oversized.name}" exceeds max size (${formatBytes(maxSizeBytes)}).`);
        return;
      }
    }
    setLocalError(null);
    const next = multiple ? [...selectedFiles, ...list] : [list[0]];
    if (files === undefined) setInternalFiles(next);
    onFilesChange?.(next);
  };

  const handleRemove = (index: number) => {
    const next = selectedFiles.filter((_, idx) => idx !== index);
    if (files === undefined) setInternalFiles(next);
    onFilesChange?.(next);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    commitFiles(e.dataTransfer.files);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  return (
    <div className={`${styles.container} ${className}`.trim()}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      )}

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled ? 'true' : undefined}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={handleKeyDown}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`${styles.dropzone} ${dragging ? styles.dropzone_active : ''} ${disabled ? styles.dropzone_disabled : ''} ${activeError ? styles.dropzone_error : ''}`.trim()}
      >
        <span className={styles.primaryText}>Choose file{multiple ? 's' : ''}</span>
        {hint && <span className={styles.hint}>{hint}</span>}
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => commitFiles(e.target.files)}
          className={styles.hiddenInput}
        />
      </div>

      {selectedFiles.length > 0 && (
        <ul className={styles.fileList} aria-label="Selected files">
          {selectedFiles.map((file, index) => (
            <li key={`${file.name}-${file.size}-${index}`} className={styles.fileItem}>
              <span className={styles.fileMeta}>
                <span className={styles.fileName}>{file.name}</span>
                <span className={styles.fileSize}>{formatBytes(file.size)}</span>
              </span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  className={styles.removeButton}
                  aria-label={`Remove ${file.name}`}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {activeError && (
        <div role="alert" className={styles.errorMessage}>
          {activeError}
        </div>
      )}
    </div>
  );
};

export default ChitiFileUpload;
