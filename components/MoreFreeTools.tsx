// Sister-site links in the site footer. Native <details> keeps the block
// closed by default and still puts every href in the HTML with no JavaScript.
const SISTER_TOOLS = [
  {
    name: "SJ Tours and Travels",
    href: "https://www.sjtravel.in/trip-quote",
    blurb: "See a day-by-day plan and an estimated cost for your trip.",
  },
  {
    name: "DarshanSlot",
    href: "https://darshanslot.pages.dev/ttd-alerts/",
    blurb: "Get reminders before Tirumala TTD darshan quota releases.",
  },
  {
    name: "RaahVue",
    href: "https://raahvue.pages.dev/share",
    blurb: "Make a shareable card for your road trip with the route, distance and journey times.",
  },
  {
    name: "SunSeat",
    href: "https://getsunseat.pages.dev/golden-hour",
    blurb: "Check which window to choose for sunrise, sunset or golden hour on your journey.",
  },
  {
    name: "Bharat Build",
    href: "https://bharatbuild-site.pages.dev/near-me",
    blurb: "Find expressways, metro lines, airports and other infrastructure projects near you or near a PIN code.",
  },
  {
    name: "ShieldIndia",
    href: "https://shieldindia.pages.dev/scam-checker/",
    blurb: "Check a suspicious message, link or UPI ID for warning signs, right on your phone.",
  },
  {
    name: "PrepPal UGC NET",
    href: "https://preppal-ugcnet.pages.dev/exam-mode/",
    blurb: "Practise for UGC NET with a free timed mock test.",
  },
] as const;

export default function MoreFreeTools() {
  return (
    <details className="more-free-tools">
      <summary>More free tools from us</summary>
      <nav aria-label="More free tools from us">
        <ul>
          {SISTER_TOOLS.map((tool) => (
            <li key={tool.href}>
              <a href={tool.href}>{tool.name}</a>
              {" — "}
              {tool.blurb}
            </li>
          ))}
        </ul>
      </nav>
    </details>
  );
}
