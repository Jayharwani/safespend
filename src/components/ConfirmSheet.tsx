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
      <p className="muted" style={{ margin: "0 6px 22px" }}>
        Your balance, paycheck, bills and spending history will be erased from this device. This can't be undone.
      </p>
      <div style={{ display: "grid", gap: 10 }}>
        <button type="button" className="btn btn--soft" onClick={onExport}>
          Save a backup first
        </button>
        <button type="button" className="btn btn--short" onClick={onConfirm}>
          Delete everything
        </button>
      </div>
    </Sheet>
  );
}
