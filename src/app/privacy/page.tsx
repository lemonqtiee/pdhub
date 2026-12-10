import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT, SiteBar, SiteFooter } from "@/components/SiteChrome";
import "../site.css";

export const metadata: Metadata = { title: "Privacy policy" };

const UPDATED = "December 10, 2026";

const TOC = [
  ["collect", "What we collect"],
  ["cor", "Certificates of Registration"],
  ["drive", "Google Drive"],
  ["access", "Who can see what"],
  ["storage", "Where it is stored"],
  ["cookies", "Cookies"],
  ["choices", "Your choices"],
  ["changes", "Changes"],
];

export default function PrivacyPage() {
  return (
    <main className="site">
      <div className="doc-head">
        <SiteBar />
        <div className="wrap">
          <h1>Privacy policy</h1>
          <p>How the Programmers&apos; Den workspace handles information. Last updated {UPDATED}.</p>
        </div>
      </div>

      <div className="wrap doc">
        <nav className="toc" aria-label="On this page">
          <b>On this page</b>
          {TOC.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}
        </nav>

        <div className="prose">
          <div className="glance">
            <div><b>Private</b><span>Login required. Signed-out visitors see nothing.</span></div>
            <div><b>Not sold</b><span>No ads, no tracking, no sharing for profit.</span></div>
            <div><b>COR not kept</b><span>The PDF is read and discarded, never stored.</span></div>
          </div>

          <p>
            This site is the private workspace of Programmers&apos; Den, a school organization. Its officers and members use it to share files, plan officer schedules and event
            deployment, and keep the organization&apos;s finance records.
          </p>

          <section id="collect">
            <h2>What we collect</h2>
            <ul>
              <li><b>Login details.</b> Your email address and a password chosen when an admin created your login. Passwords are stored by our login provider in hashed form; we cannot read them.</li>
              <li><b>Officer details.</b> An officer&apos;s name, program, section, role in the organization, and class schedule (days and times, subject and room).</li>
              <li><b>Deployment plans.</b> Which officer is assigned to which event and time.</li>
              <li><b>Finance entries.</b> The organization&apos;s own records of money in, out and transferred, entered by the finance role.</li>
            </ul>
          </section>

          <section id="cor">
            <h2>Certificates of Registration</h2>
            <p>
              An admin can upload an officer&apos;s Certificate of Registration (COR) so the site can read the name, program, section, term and class times. The file is read in
              memory and then discarded. It is not saved, and it is not written to logs. Only the details listed above are kept, and only after an admin confirms them.
              Student numbers, grades, fees and faculty names are ignored.
            </p>
          </section>

          <section id="drive">
            <h2>Google Drive</h2>
            <p>
              The Resources screen shows and manages one shared Google Drive folder belonging to the organization. An organization admin signs in with Google once to allow this site
              to work with that folder. We use that permission only to list, upload, rename and move to trash the files inside that one folder, on behalf of signed-in members. We do not read
              your personal Google account, your email, your contacts or any file outside the folder. Files stay in Google Drive; this site does not keep its own copy.
            </p>
          </section>

          <section id="access">
            <h2>Who can see what</h2>
            <ul>
              <li><b>Officers</b> can open Resources.</li>
              <li><b>Finance</b> can open Resources and the finance records, and add entries.</li>
              <li><b>Admins</b> can open Resources, officer schedules, deployment and members, and view (not change) finance records.</li>
            </ul>
            <p>The database enforces these limits, not only the screens. Nobody who is signed out can read any of this information.</p>
          </section>

          <section id="storage">
            <h2>Where it is stored</h2>
            <p>
              Data is stored with Supabase (database and logins) and the site is hosted on Vercel. Files are stored in Google Drive. These providers process data for us to run the site.
              We do not sell your information, share it for advertising, or use it for anything other than running the organization&apos;s workspace.
            </p>
          </section>

          <section id="cookies">
            <h2>Cookies</h2>
            <p>The site uses only the cookies needed to keep you signed in. There are no advertising or tracking cookies.</p>
          </section>

          <section id="choices">
            <h2>Your choices</h2>
            <p>
              You can ask to see, correct or delete your information, or to remove your login, by contacting us at <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
              An admin can also remove an officer or member on the site. Finance entries are a permanent record of the organization and cannot be edited or deleted once added.
              Whoever manages the Drive folder can revoke this site&apos;s access at any time from their Google account&apos;s security settings.
            </p>
          </section>

          <section id="changes">
            <h2>Changes</h2>
            <p>If this policy changes, the date at the top will be updated.</p>
          </section>

          <p style={{ marginTop: 28 }}><Link href="/">Back to home</Link></p>
        </div>
      </div>

      <SiteFooter />
    </main>
  );
}
