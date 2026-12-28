const THEME_INIT_SCRIPT = `
(function(){
  try {
    var s = localStorage.getItem('theme');
    var d = s === 'dark' || (!s && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (d) document.documentElement.classList.add('dark');
  } catch(e){}
})();
`;

export function DocumentHeadAssets() {
  return (
    <>
      <link rel="icon" type="image/x-icon" sizes="16x16 32x32 48x48" href="/favicon.ico?v=bird" />
      <link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg?v=bird" />
      <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=bird" />
      <link rel="manifest" href="/site.webmanifest" />
      <meta name="google-adsense-account" content="ca-pub-8411665379717170" />
      <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
      <meta name="theme-color" content="#1d251f" media="(prefers-color-scheme: dark)" />
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      <script
        async
        src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8411665379717170"
        crossOrigin="anonymous"
      />
    </>
  );
}

export function AdSenseScript() {
  return null;
}
