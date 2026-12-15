import "../globals.css";
import { DocumentHeadAssets, AdSenseScript } from "@/components/layout/DocumentHeadScripts";

const INSTANT_LANG_REDIRECT = `
(function(){
  try {
    var ua = navigator.userAgent || "";
    if (/bot|crawler|spider|slurp|bingpreview|googlebot|baiduspider|yandex|duckduckbot|facebookexternalhit|twitterbot|linkedinbot|applebot|semrush|ahrefs|bytespider|mediapartners-google/i.test(ua)) return;
    document.documentElement.style.visibility = "hidden";
    var saved = null;
    try { saved = localStorage.getItem("lang"); } catch(e) {}
    var supported = ["en", "zh", "ja", "ko", "es"];
    if (saved && supported.indexOf(saved) !== -1) {
      window.location.replace("/" + saved);
      return;
    }
    var nav = (navigator.language || "").toLowerCase();
    var target = "/en";
    if (nav.indexOf("zh") === 0) target = "/zh";
    else if (nav.indexOf("ja") === 0) target = "/ja";
    else if (nav.indexOf("ko") === 0) target = "/ko";
    else if (nav.indexOf("es") === 0) target = "/es";
    window.location.replace(target);
  } catch(e) {
    window.location.replace("/en");
  }
})();
`;

export default function RootEntryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INSTANT_LANG_REDIRECT }} />
        <DocumentHeadAssets />
      </head>
      <body className="bg-bg-base text-primary font-sans antialiased">
        <AdSenseScript />
        {children}
      </body>
    </html>
  );
}
