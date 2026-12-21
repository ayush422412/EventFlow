import { useEffect, useRef } from "react";

export default function Modal({ title, close, busy, children }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby="modal-title"
      onCancel={(event) => busy ? event.preventDefault() : close()}
      className="m-auto w-[92vw] max-w-lg rounded-2xl p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50">
      <h2 id="modal-title" className="mb-5 text-xl font-bold">{title}</h2>
      {children}
    </dialog>
  );
}
