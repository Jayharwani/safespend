import Sheet from "./Sheet";

interface ConfirmSheetProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onExport: () => void;
}

export default function ConfirmSheet({ open, onClose, onConfirm, onExport }: ConfirmSheetProps) {
  return (
    <Sheet open={open} title="Delete everything?" onClose={onClose}>
      <p style={{ marginBottom: 22, color: "var(--ink-soft)" }}>
        Your balance, paycheck, bills and spending history will be erased from this device. This can't be undone.
      </p>
      <div style={{ display: "grid", gap: 10 }}>
        <button type="button" className="btn btn--soft" onClick={onExport}>
          Export a backup first
        </button>
        <button type="button" className="btn btn--danger" onClick={onConfirm}>
          Delete everything
        </button>
      </div>
    </Sheet>
  );
}
