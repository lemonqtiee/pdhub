import Image from "next/image";
import Link from "next/link";

export const CONTACT = "progdenofficial@gmail.com";

export function SiteBar() {
  return (
    <div className="wrap bar">
      <Link href="/" className="brand">
        <span><Image src="/logo.png" alt="" width={34} height={34} priority /></span>
        Programmers&apos; Den
      </Link>
      <nav aria-label="Main">
        <Link href="/privacy" className="hide-s">Privacy</Link>
        <Link href="/resources" className="btn pri sm">Sign in</Link>
      </nav>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer>
      <div className="wrap">
        <span>&copy; Programmers&apos; Den</span>
        <nav aria-label="Footer">
          <Link href="/">Home</Link>
          <Link href="/privacy">Privacy policy</Link>
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
        </nav>
      </div>
    </footer>
  );
}
