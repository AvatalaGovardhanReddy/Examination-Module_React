import { createContext, useCallback, useContext, useState } from 'react';
import { useToast } from './ToastProvider.jsx';
import { downloadReport } from './exportCsv.js';

// React port of core.js's modal system (openModal/closeModal/
// showActionModal/openFormModal). The old app built modal content as HTML
// strings or via raw DOM API calls; here the modal body/footer are just
// JSX, which is the natural React equivalent — same visible behavior
// (title/body/footer swapped into one shared overlay), less string-building.
const ModalContext = createContext(null);

export function ModalProvider({ children }) {
  const [modal, setModal] = useState(null); // { title, body, footer } | null
  const { showSuccessToast } = useToast();

  const closeModal = useCallback(() => setModal(null), []);

  const openModal = useCallback((title, body, footer) => {
    setModal({ title, body, footer });
  }, []);

  // opts: { icon, iconColor, showCancel = true, confirmLabel, confirmClass,
  //         confirmIcon, onConfirm, downloadName }
  // confirmLabel: null omits the confirm button entirely.
  const showActionModal = useCallback(
    (title, message, opts = {}) => {
      const handleConfirm = () => {
        closeModal();
        if (opts.onConfirm) {
          opts.onConfirm();
          return;
        }
        // A "Download"/"Export" confirm with no explicit action saves the
        // report currently on screen — same fallback as the old app.
        const lbl = opts.confirmLabel || '';
        if (opts.confirmIcon === 'fa-download' || /download|export/i.test(lbl)) {
          downloadReport(opts.downloadName, showSuccessToast);
        }
      };
      const body = (
        <div className="text-center" style={{ padding: '8px 0' }}>
          {opts.icon && <i className={`fas ${opts.icon}`} style={{ fontSize: 40, color: opts.iconColor || 'var(--primary)' }} />}
          <p className="text-muted" style={{ marginTop: 12, lineHeight: 1.5 }}>
            {message}
          </p>
        </div>
      );
      const footer = (
        <>
          {opts.showCancel !== false && (
            <button className="btn" onClick={closeModal}>
              Close
            </button>
          )}
          {opts.confirmLabel !== null && (
            <button className={`btn ${opts.confirmClass || 'btn-primary'}`} onClick={handleConfirm}>
              {opts.confirmIcon && <i className={`fas ${opts.confirmIcon}`} />} {opts.confirmLabel || 'OK'}
            </button>
          )}
        </>
      );
      openModal(title, body, footer);
    },
    [closeModal, openModal, showSuccessToast],
  );

  // fields: JSX form content. onSubmit: called on Submit click — the caller
  // is responsible for reading its own field state (via hooks in the field
  // component) and closing the modal itself once done, same division of
  // responsibility as the old app's onSubmit callback.
  const openFormModal = useCallback(
    (title, fields, submitLabel, onSubmit) => {
      const footer = (
        <>
          <button className="btn" onClick={closeModal}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={onSubmit}>
            {submitLabel || 'Submit'}
          </button>
        </>
      );
      openModal(title, fields, footer);
    },
    [closeModal, openModal],
  );

  return (
    <ModalContext.Provider value={{ openModal, closeModal, showActionModal, openFormModal }}>
      {children}
      <div className={`modal-overlay${modal ? ' show' : ''}`}>
        <div className="modal">
          <div className="modal-header">
            <h3>{modal?.title || 'Modal'}</h3>
            <button className="modal-close" onClick={closeModal}>
              &times;
            </button>
          </div>
          <div className="modal-body">{modal?.body}</div>
          <div className="modal-footer">
            {modal?.footer || (
              <>
                <button className="btn" onClick={closeModal}>
                  Cancel
                </button>
                <button className="btn btn-primary" onClick={closeModal}>
                  Save
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </ModalContext.Provider>
  );
}

export function useModal() {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error('useModal must be used within a ModalProvider');
  return ctx;
}
