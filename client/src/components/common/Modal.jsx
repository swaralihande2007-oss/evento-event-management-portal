import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-2xl' }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={handleBackdropClick}
      aria-labelledby="evento-modal-title"
      className="evento-dialog w-full p-4"
    >
      {isOpen && (
        <div className={`mx-auto w-full ${maxWidth} overflow-hidden rounded-3xl border border-lavender-300 bg-white shadow-soft`}>
          <div className="flex items-center justify-between border-b border-lavender-200 px-6 py-4">
            <h2 id="evento-modal-title" className="font-display text-lg font-bold text-plum">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-xl p-1.5 text-plum-500 transition-colors hover:bg-lavender/60 hover:text-plum"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="max-h-[82vh] overflow-y-auto p-6">{children}</div>
        </div>
      )}
    </dialog>
  );
}
