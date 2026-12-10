import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy policy" };

const UPDATED = "December 10, 2026";
const CONTACT = "progdenofficial@gmail.com";

export default function PrivacyPage() {
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "40px 20px 72px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 28 }}>
        <span style={{ background: "var(--ink)", borderRadius: 12, padding: 6, display: "grid" }}><Image src="/logo.png" alt="" width={34} height={34} priority /></span>
        <b style={{ font: "700 18px var(--display)", letterSpacing: "-.01em" }}>Programmers&apos; Den</b>
      </div>

      <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: "-.025em" }}>Privacy policy</h1>
      <p className="mut" style={{ marginTop: 4 }}>Last updated {UPDATED}</p>

      <p style={{ marginTop: 20 }}>
        This site is the private workspace of Programmers&apos; Den, a school organization. It is used by the organization&apos;s officers and members to share files,
        plan officer schedules and event deployment, and keep the organization&apos;s finance records. This page explains what information it handles.
      </p>

      <h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 28 }}>What we collect</h2>
      <ul style={{ paddingLeft: 20, marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
        <li><b>Login details.</b> Your email address and a password chosen when an admin created your login. Passwords are stored by our login provider in hashed form; we cannot read them.</li>
        <li><b>Officer details.</b> An officer&apos;s name, program, section, role in the organization, and class schedule (days and times, subject and room).</li>
        <li><b>Deployment plans.</b> Which officer is assigned to which event and time.</li>
        <li><b>Finance entries.</b> The organization&apos;s own records of money in, out and transferred, entered by the finance role.</li>
      </ul>

      <h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 28 }}>Certificates of Registration</h2>
      <p style={{ marginTop: 8 }}>
        An admin can upload an officer&apos;s Certificate of Registration (COR) so the site can read the name, program, section, term and class times. The file is read in
        memory and then discarded. It is not saved, and it is not written to logs. Only the details listed above are kept, and only after an admin confirms them.
        Student numbers, grades, fees and faculty names are ignored.
      </p>

      <h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 28 }}>Google Drive</h2>
      <p style={{ marginTop: 8 }}>
        The Resources screen shows and manages one shared Google Drive folder belonging to the organization. An organization admin signs in with Google once to allow this site
        to work with that folder. We use that permission only to list, upload, rename and move to trash the files inside that one folder, on behalf of signed-in members. We do not read
        your personal Google account, your email, your contacts or any file outside the folder. Files stay in Google Drive; this site does not keep its own copy.
      </p>

      <h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 28 }}>Who can see what</h2>
      <ul style={{ paddingLeft: 20, marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
        <li><b>Officers</b> can open Resources.</li>
        <li><b>Finance</b> can open Resources and the finance records, and add entries.</li>
        <li><b>Admins</b> can open Resources, officer schedules, deployment and members, and view (not change) finance records.</li>
      </ul>
      <p style={{ marginTop: 8 }}>The database enforces these limits, not only the screens. Nobody who is signed out can read any of this information.</p>

      <h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 28 }}>Where it is stored</h2>
      <p style={{ marginTop: 8 }}>
        Data is stored with Supabase (database and logins) and the site is hosted on Vercel. Files are stored in Google Drive. These providers process data for us to run the site.
        We do not sell your information, share it for advertising, or use it for anything other than running the organization&apos;s workspace.
      </p>

      <h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 28 }}>Cookies</h2>
      <p style={{ marginTop: 8 }}>The site uses only the cookies needed to keep you signed in. There are no advertising or tracking cookies.</p>

      <h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 28 }}>Your choices</h2>
      <p style={{ marginTop: 8 }}>
        You can ask to see, correct or delete your information, or to remove your login, by contacting us at <a href={`mailto:${CONTACT}`} style={{ color: "var(--g2)" }}>{CONTACT}</a>.
        An admin can also remove an officer or member on the site. Finance entries are a permanent record of the organization and cannot be edited or deleted once added.
        Whoever manages the Drive folder can revoke this site&apos;s access at any time from their Google account&apos;s security settings.
      </p>

      <h2 style={{ fontSize: 20, fontWeight: 700, marginTop: 28 }}>Changes</h2>
      <p style={{ marginTop: 8 }}>If this policy changes, the date at the top will be updated.</p>

      <p style={{ marginTop: 32 }}><Link href="/login" style={{ color: "var(--g2)", fontWeight: 600 }}>Back to sign in</Link></p>
    </main>
  );
}
