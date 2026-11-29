import type { ReactNode } from "react";
import "./auth-screen.css";

type AuthScreenProps = {
  title: string;
  lead: string;
  imageSrc?: string;
  imageCaption?: string;
  className?: string;
  children: ReactNode;
};

export default function AuthScreen({
  title,
  lead,
  imageSrc,
  imageCaption,
  className = "",
  children,
}: AuthScreenProps) {
  const rootClassName = [
    "auth",
    imageSrc ? "auth--with-photo" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main className={rootClassName}>
      <section className="auth__panel">
        <p className="auth__mark">TrainYourself</p>
        <h1>{title}</h1>
        <p className="auth__lead">{lead}</p>
        {children}
      </section>
      {imageSrc ? (
        <div
          className="auth__photo"
          style={{ "--auth-photo": `url("${imageSrc}")` } as React.CSSProperties}
        >
          <img src={imageSrc} alt="" />
          {imageCaption ? <h1 className="auth__caption">{imageCaption}</h1> : null}
        </div>
      ) : null}
    </main>
  );
}
