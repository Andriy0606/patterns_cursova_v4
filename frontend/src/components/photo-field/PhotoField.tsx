import { useEffect, useRef, useState } from "react";
import "./photo-field.css";

type PhotoFieldProps = {
  label: string;
  image: string;
  onImage: (image: string) => void;
  disabled?: boolean;
};

export default function PhotoField({ label, image, onImage, disabled }: PhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);
  const busy = disabled || pending;

  useEffect(() => {
    setBroken(false);
    setError(null);
  }, [image]);

  async function choose(file: File | undefined) {
    if (!file || busy) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/uploads", { method: "POST", body });
      const payload = (await response.json().catch(() => null)) as { path?: string; message?: string } | null;
      if (!response.ok || !payload?.path) {
        const message = payload?.message;
        throw new Error(message && !message.includes("must ") ? message : "Не вдалося завантажити фото");
      }
      setBroken(false);
      onImage(payload.path);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Не вдалося завантажити фото");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="photo-field">
      <p className="photo-field__label">{label}</p>
      {image.trim() !== "" && !broken ? (
        <img className="photo-field__preview" src={image.trim()} alt="" onError={() => setBroken(true)} />
      ) : null}
      <div className="photo-field__actions">
        <button className="btn btn--ghost" type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
          {pending ? "Завантажуємо…" : image.trim() === "" ? "Обрати фото" : "Замінити фото"}
        </button>
        <input
          ref={inputRef}
          className="photo-field__file"
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void choose(file);
          }}
        />
        {image.trim() !== "" ? (
          <button className="photo-field__clear" type="button" disabled={busy} onClick={() => onImage("")}>
            Прибрати фото
          </button>
        ) : null}
      </div>
      <p className="photo-field__hint">
        Файл із пристрою: jpg, png, gif або webp. Без фото картка лишається порожньою.
      </p>
      {error ? <p className="photo-field__error">{error}</p> : null}
    </div>
  );
}
