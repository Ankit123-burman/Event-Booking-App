import Button from "./Button.jsx";
import Modal from "./Modal.jsx";

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirm",
  onConfirm,
  onCancel,
  loading = false,
  danger = false,
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="stack">
        <p className="muted">{message}</p>
        <div className="row row-end">
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
          <Button variant={danger ? "danger" : "primary"} disabled={loading} onClick={onConfirm}>{loading ? "Working..." : confirmLabel}</Button>
        </div>
      </div>
    </Modal>
  );
}
