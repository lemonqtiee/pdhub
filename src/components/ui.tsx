import Image from "next/image";
import type { ReactNode } from "react";

const AVC: [string, string][] = [
  ["#D3F1DF", "#01604A"], ["#E8E6DF", "#1A211D"], ["#C9E8B2", "#2D5A12"],
  ["#CBE6DE", "#014A3A"], ["#EAEECB", "#4A5200"], ["#DDE2DC", "#1A211D"],
];

/** Profile photos, by login email. Anyone not listed gets their initials. Files live in public/avatars. */
const PHOTOS: Record<string, string> = {
  "progdenofficial@gmail.com": "/avatars/admin.jpg",
};
export const photoFor = (email?: string | null) => (email ? PHOTOS[email.toLowerCase()] : undefined);

export function Avatar({ name, size = 36, photo }: { name: string; size?: number; photo?: string }) {
  const [bg, fg] = AVC[[...name].reduce((n, x) => n + x.charCodeAt(0), 0) % AVC.length];
  if (photo) {
    return (
      <span className="av" aria-hidden="true" style={{ width: size, height: size, overflow: "hidden", background: bg }}>
        <Image src={photo} alt="" width={size * 2} height={size * 2} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 25%" }} />
      </span>
    );
  }
  return (
    <span className="av" aria-hidden="true"
      style={{ width: size, height: size, background: bg, color: fg, fontSize: Math.round(size * 0.38) }}>
      {name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
    </span>
  );
}

export function PageHeader({ title, sub, children }: { title: string; sub: string; children?: ReactNode }) {
  return (
    <header className="ph">
      <div><h2>{title}</h2><p>{sub}</p></div>
      <div className="tools">{children}</div>
    </header>
  );
}

export function Seg<T extends string>({ items, value, onChange, label }: {
  items: { id: T; label: ReactNode; count?: number; aria?: string }[];
  value: T; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} type="button" aria-pressed={value === it.id} aria-label={it.aria}
          className={it.count === 0 ? "zero" : ""} onClick={() => onChange(it.id)}>
          {it.label}{it.count !== undefined && <span className="ct">{it.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return <div className="fld"><label htmlFor={id}>{label}</label>{children}</div>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><b>{title}</b>{children && <span>{children}</span>}</div>;
}
