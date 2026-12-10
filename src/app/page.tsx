import Link from "next/link";
import { Icon, type IconName } from "@/components/Icon";
import { SiteBar, SiteFooter } from "@/components/SiteChrome";
import "./site.css";

const FEATURES: { icon: IconName; t: string; d: string }[] = [
  { icon: "resources", t: "Resources", d: "One shared Google Drive folder for the organization's files, with upload, rename and delete right from the browser." },
  { icon: "officers", t: "Officers", d: "Each officer's class schedule, read from their Certificate of Registration, so everyone can see who is free and when." },
  { icon: "deployment", t: "Deployment", d: "Plan which officers cover which event and time, with clashes against classes ruled out for you." },
  { icon: "finance", t: "Finance", d: "A running record of money in, out and moved between accounts. Entries can be added, never edited or deleted." },
];

const ROLES = [
  { t: "Officers", d: "Open the shared files in Resources." },
  { t: "Finance", d: "Resources, plus record and review the organization's money." },
  { t: "Admins", d: "Everything above, plus schedules, deployment and members. Finance is view only." },
];

// Free time as a column of blocks: [top px, height px, kind]. 42px is one hour, 7:00 to 12:00.
const PEEK: [number, number, "" | "free" | "pick"][][] = [
  [[0, 63, ""], [84, 42, "free"], [147, 50, ""]],
  [[21, 84, "free"], [126, 63, ""]],
  [[0, 42, ""], [63, 63, "pick"], [147, 50, ""]],
  [[0, 84, "free"], [105, 84, ""]],
  [[21, 63, ""], [105, 84, "free"]],
];

export default function Home() {
  return (
    <main className="site">
      <div className="hero">
        <SiteBar />
        <div className="wrap hero-grid">
          <div>
            <span className="eyebrow"><i />Members only workspace</span>
            <h1>Everything our org needs, <em>in one place.</em></h1>
            <p className="lede">
              Programmers&apos; Den is a school organization. This is where its officers and members keep shared files, officer schedules, event deployment and finance records.
            </p>
            <div className="cta">
              <Link href="/resources" className="btn pri">Open the workspace <Icon name="arrow" size={18} /></Link>
              <Link href="/privacy" className="btn">Read the privacy policy</Link>
            </div>
            <p className="fnt">Sign in with the login an admin gave you. Public sign-up is turned off.</p>
          </div>

          <div className="peek" aria-hidden="true">
            <div className="peek-h"><b>Who is free</b><span>Wed 8:00 to 9:30</span></div>
            <div className="peek-days"><span /><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span></div>
            <div className="peek-body">
              <div className="peek-t"><span>7</span><span>9</span><span>11</span></div>
              {PEEK.map((col, i) => (
                <div className="peek-col" key={i}>
                  {col.map(([top, h, k], j) => <i key={j} className={k} style={{ top, height: h }} />)}
                </div>
              ))}
            </div>
            <div className="peek-f"><Icon name="check" size={18} />4 officers have no class at this time</div>
          </div>
        </div>
      </div>

      <div className="wrap">
        <section className="s">
          <div className="kick">What is inside</div>
          <h2 className="big">Four tools that replace the group chat scroll.</h2>
          <div className="feats">
            {FEATURES.map((f) => (
              <div className="feat" key={f.t}>
                <span className="ico"><Icon name={f.icon} size={22} /></span>
                <h3>{f.t}</h3>
                <p>{f.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="s" style={{ paddingTop: 0 }}>
          <div className="kick">Who sees what</div>
          <h2 className="big">Each person gets only what their role needs.</h2>
          <div className="who">
            {ROLES.map((r) => <div key={r.t}><b>{r.t}</b><p>{r.d}</p></div>)}
          </div>
        </section>

        <section className="trust" aria-labelledby="g">
          <div>
            <h2 id="g">Careful with your data and your Google account.</h2>
            <p>Details are in the <Link href="/privacy">privacy policy</Link>.</p>
          </div>
          <ul>
            <li><Icon name="members" size={20} />Access is by login only, and the database enforces each role, not just the screens.</li>
            <li><Icon name="doc" size={20} />A COR is read in memory and thrown away. Only the confirmed name, section and class times are kept.</li>
            <li><Icon name="resources" size={20} />Google Drive access is limited to one shared folder. Nobody&apos;s personal Google account is read.</li>
          </ul>
        </section>
      </div>

      <SiteFooter />
    </main>
  );
}
