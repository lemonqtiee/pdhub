import Image from "next/image";
import Link from "next/link";

const FEATURES = [
  { t: "Resources", d: "One shared Google Drive folder for the organization's files, with upload, rename and delete from the browser." },
  { t: "Officers", d: "Each officer's class schedule, read from their Certificate of Registration, so everyone can see who is free and when." },
  { t: "Deployment", d: "Plan which officers cover which event and time, with clashes with classes ruled out." },
  { t: "Finance", d: "The organization's record of money in, out and transferred. Entries can be added but never edited or deleted." },
];

export default function Home() {
  return (
    <main style={{ maxWidth: 880, margin: "0 auto", padding: "40px 20px 72px" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ background: "var(--ink)", borderRadius: 12, padding: 6, display: "grid" }}><Image src="/logo.png" alt="" width={34} height={34} priority /></span>
          <b style={{ font: "700 18px var(--display)", letterSpacing: "-.01em" }}>Programmers&apos; Den</b>
        </div>
        <Link href="/resources" className="btn pri" style={{ height: 40 }}>Sign in</Link>
      </header>

      <section style={{ marginTop: 72 }}>
        <h1 style={{ fontSize: "clamp(34px,6vw,56px)", fontWeight: 700, letterSpacing: "-.03em", lineHeight: 1.05, maxWidth: 640 }}>
          The workspace for our school organization.
        </h1>
        <p style={{ marginTop: 16, fontSize: 18, color: "var(--ink2)", maxWidth: 560 }}>
          Programmers&apos; Den is a school organization. This site is where its officers and members keep shared files, officer schedules, event deployment and finance records in one place.
        </p>
        <div style={{ display: "flex", gap: 12, marginTop: 24, flexWrap: "wrap" }}>
          <Link href="/resources" className="btn pri" style={{ height: 44 }}>Open the workspace</Link>
          <Link href="/privacy" className="btn" style={{ height: 44 }}>Privacy policy</Link>
        </div>
        <p className="fnt" style={{ marginTop: 12 }}>Access is by login only. Accounts are created by the organization&apos;s admins.</p>
      </section>

      <section style={{ marginTop: 64, display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
        {FEATURES.map((f) => (
          <div key={f.t} className="card" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>{f.t}</h2>
            <p className="mut" style={{ marginTop: 6 }}>{f.d}</p>
          </div>
        ))}
      </section>

      <section style={{ marginTop: 48 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>How it uses Google</h2>
        <p style={{ marginTop: 8, color: "var(--ink2)", maxWidth: 640 }}>
          An organization admin connects one shared Google Drive folder. The site works only with files inside that folder, for signed-in members, and never reads anyone&apos;s personal Google account.
          Details are in the <Link href="/privacy" style={{ color: "var(--g2)", fontWeight: 600 }}>privacy policy</Link>.
        </p>
      </section>

      <footer className="fnt" style={{ marginTop: 56, display: "flex", gap: 16, flexWrap: "wrap" }}>
        <span>Programmers&apos; Den</span>
        <Link href="/privacy" style={{ color: "var(--g2)" }}>Privacy policy</Link>
        <a href="mailto:progdenofficial@gmail.com" style={{ color: "var(--g2)" }}>progdenofficial@gmail.com</a>
      </footer>
    </main>
  );
}
