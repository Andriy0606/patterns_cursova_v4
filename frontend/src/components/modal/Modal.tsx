import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import "./modal.css";

export type ModalAction = {
  label: string;
  to?: string;
  onClick?: () => void;
  danger?: boolean;
};

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  primaryAction?: ModalAction;
  secondaryAction?: ModalAction;
};

function ActionButton({
  action,
  variant,
}: {
  action: ModalAction;
  variant: "primary" | "ghost";
}) {
  const className =
    variant === "ghost"
      ? "btn btn--ghost modal__btn"
      : action.danger
        ? "btn btn--danger modal__btn"
        : "btn modal__btn";

  if (action.to) {
    return (
      <Link className={className} to={action.to} onClick={action.onClick}>
        {action.label}
      </Link>
    );
  }

  return (
    <button type="button" className={className} onClick={action.onClick}>
      {action.label}
    </button>
  );
}

export default function Modal({
  open,
  onClose,
  title,
  children,
  primaryAction,
  secondaryAction,
}: ModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="modal__close"
          aria-label="Закрити"
          onClick={onClose}
        >
          ×
        </button>
        {title ? <h2 className="modal__title">{title}</h2> : null}
        <div className="modal__body">{children}</div>
        {primaryAction || secondaryAction ? (
          <div className="modal__actions">
            {primaryAction ? (
              <ActionButton action={primaryAction} variant="primary" />
            ) : null}
            {secondaryAction ? (
              <ActionButton action={secondaryAction} variant="ghost" />
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
