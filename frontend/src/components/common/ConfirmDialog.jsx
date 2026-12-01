import { useEffect, useRef } from "react";

function ConfirmDialog({
  title,
  children,
  confirmLabel,
  cancelLabel = "Cancel",
  pending,
  destructive = false,
  error,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    // Closing a native dialog restores focus to the button that opened it.
    return () => dialog.close();
  }, []);

  function handleEscape(event) {
    event.preventDefault();
    if (!pending) onCancel();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirmation-title"
      data-destructive={destructive}
      onCancel={handleEscape}
    >
      <h2 id="confirmation-title">{title}</h2>
      {children}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="actions">
        <button
          type="button"
          className="button secondary"
          disabled={pending}
          onClick={onCancel}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          className={destructive ? "button danger" : "button"}
          disabled={pending}
          onClick={onConfirm}
        >
          {pending ? "Working…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}

export { ConfirmDialog };
