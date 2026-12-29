// The way from a guide to the App Store. Loaded by js/analytics.js, and does
// nothing until the app is on the App Store (the page then has html.live).
//   Phones     guides: a slim bar at the bottom once the reader has scrolled.
//              First screen: a slim bar at the top once its button is gone.
//              Both step aside while a button of the page is on screen.
//   Computers  guides: a small card with a QR code, in the empty right margin.
//   Instagram, Facebook and TikTok on iPhone: their built-in browsers have been
//              reported to swallow App Store links. If the store has not opened
//              two seconds after a press, say how to get there.
const ua = navigator.userAgent, live = document.documentElement.classList.contains("live");
const JA = document.documentElement.lang === "ja";
const isIos = /iPhone|iPod/.test(ua), isPhone = isIos || /Android/i.test(ua), root = new URL("../", import.meta.url);

function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, v);
  node.append(...children);
  return node;
}
function closeButton(onClose) {
  const x = el("button", { type: "button", class: "close", "aria-label": JA ? "閉じる" : "Close" }, "\u00d7");
  x.addEventListener("click", onClose);
  return x;
}
function showWhileReading(node, from) {
  let scrolled = false, seen = new Set(), closed = false;
  const update = () => node.classList.toggle("on", scrolled && !seen.size && !closed);
  const onScroll = () => { scrolled = scrollY > from; update(); };
  addEventListener("scroll", onScroll, { passive: true });
  const io = new IntersectionObserver((list) => { list.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); update(); });
  document.querySelectorAll("main a[data-store]").forEach((a) => io.observe(a));
  onScroll();
  return () => { closed = true; update(); };
}
if (live) {
  const own = document.querySelector("main a[data-store]"), article = document.querySelector("main.article"), top = document.querySelector(".getbar.top");
  if (top && isIos) showWhileReading(top, 300);
  if (article && own && isIos) {
    const bar = el("div", { class: "getbar bottom", role: "complementary", "aria-label": "Three Stems app" },
      el("img", { src: new URL("images/rin-peer.webp", root).href, alt: "", width: 46, height: 46 }),
      el("div", {}, "Will your flowers pass?", el("small", {}, "Free, no ads")),
      el("a", { "data-td-button": "article_bar", href: own.href, "aria-label": "Get Three Stems on the App Store" }, "Get"));
    let close;
    bar.append(closeButton(() => { close(); document.body.style.paddingBottom = ""; }));
    document.body.append(bar);
    document.body.style.paddingBottom = "76px";
    close = showWhileReading(bar, 300);
  }
  if (article && !isPhone && matchMedia("(min-width:1260px) and (min-height:560px)").matches) {
    const card = el("div", { class: "sidecard", role: "complementary", "aria-label": "Three Stems app" });
    let close;
    card.append(closeButton(() => close()), el("b", {}, "Will your flowers pass?"),
      el("img", { src: new URL("images/qr-article.svg", root).href, alt: "QR code: get Three Stems on your iPhone", width: 132, height: 132 }),
      "Free iPhone app. Scan with your camera.");
    document.body.append(card);
    close = showWhileReading(card, 300);
  }
}
if (live && isIos && /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance/i.test(ua)) {
  document.addEventListener("click", (event) => {
    const a = event.target.closest && event.target.closest('a[href*="apps.apple.com"]');
    if (!a) return;
    let left = false;
    const hidden = () => { if (document.hidden) left = true; };
    addEventListener("pagehide", () => { left = true; }, { once: true });
    document.addEventListener("visibilitychange", hidden);
    setTimeout(() => { document.removeEventListener("visibilitychange", hidden); if (!left && !document.hidden) help(a.href); }, 2000);
  });
}
function help(href) {
  if (document.querySelector(".help")) return;
  const copy = el("button", { type: "button", class: "copy" }, JA ? "App Storeのリンクをコピー" : "Copy the App Store link");
  copy.addEventListener("click", () => {
    const show = () => { copy.textContent = href; };
    if (navigator.clipboard) navigator.clipboard.writeText(href).then(() => { copy.textContent = JA ? "コピーしました。Safariに貼り付けてください" : "Copied. Paste it in Safari"; }, show); else show();
  });
  const box = el("div", { class: "help", role: "alert" }, el("b", {}, JA ? "App Storeが開きませんか？" : "App Store didn't open?"),
    el("p", {}, JA ? "InstagramやTikTokなどの中で開いた画面からは、App Storeを開けないことがあります。画面の隅のメニュー（\u22ef）から、外部ブラウザかSafariで開き直してください。" : "This app's browser can block it. Open the menu in the corner (\u22ef), then choose the external browser or Safari."), copy);
  box.append(closeButton(() => box.remove()));
  document.body.append(box);
}
