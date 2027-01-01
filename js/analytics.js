// Visit counts for this website, sent to TelemetryDeck. The app itself sends
// nothing. Same file as GosyuinMap's site, with its own App ID.
// Disclosed in privacy.html, section 5 "This website".
//
//   web.pageview        every page: path, referrer host (never the full
//                       address), ct / utm_source / utm_campaign if present,
//                       browser language, and source (below).
//   web.appstore_click  an App Store link pressed: page, button, source.
//   web.try_first       a flower on the first screen was moved (once a view).
//   web.try_solved      Rin had no complaint left (once a view).
//
// source is where the visit came from. It is on every signal and never empty,
// so no visit is left as plain "direct":
//   link_<ct>       a tagged link of ours (link_yt_1224)
//   utm_<source>    a link tagged by someone else (utm_chatgpt.com)
//   site_<host>     another site (site_www.google.com)
//   app_<name>      no tag and no site, opened inside an app (app_instagram)
//   automated       a program, not a person: the browser says so itself
//   internal        from this site, in a new tab, first source not known
//                   (a ct on the screen it was opened from is used instead)
//   reopened        an old tab loaded again: not a new arrival, read it apart
//   unknown         none of the above: address typed, a bookmark, or an app
//                   or mail that does not say where the link was
// It is kept for the tab, so later pages and presses carry the first source.
// Files that no person opens as a screen (/ads.txt, /app-ads.txt, /wp-login.php:
// they land on 404.html) are not counted at all.
//
// No cookies, no localStorage. A random id, the ct and the source live in
// sessionStorage only, so they are gone when the tab is closed. Of the browser
// name (user agent) only the app name or "automated" is sent, never the text
// itself: no fingerprinting, no IP handling by us.
//
// It also carries the campaign: a visitor who arrived with ?ct=x (a bio link,
// a post, the QR code of a shared picture) has that ct put on every App Store
// link, so App Store Connect credits the download to it. pt and mt stay.
// Apple takes at most 30 characters of ct, so longer ones are cut there.
//
// The SDK is TelemetryDeck's JavaScript SDK 2.0.4 (@telemetrydeck/sdk, MIT,
// js/telemetrydeck-LICENSE.txt), copied unchanged from the npm package
// (dist/telemetrydeck.js, sha256 aae317a2...0f) so the site loads nothing
// from anywhere else.

import TelemetryDeck from "./telemetrydeck-2.0.4.js";

const APP_ID = "B36206B0-0005-4B1E-87F3-34A04F5559B4";
const CT = /^[a-z0-9_]{1,40}$/;
const TAG = /^[A-Za-z0-9_.-]{1,60}$/;

function session(key, make) {
  try {
    let value = sessionStorage.getItem(key);
    if (!value) {
      value = make();
      if (value) sessionStorage.setItem(key, value);
    }
    return value;
  } catch (e) {
    return make();
  }
}

function randomId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const params = new URLSearchParams(location.search);
// A link opened in a new tab starts an empty session. If the screen it was
// opened from, on this site, had a ct in its address, that is the campaign.
function openerCt() {
  try {
    if (sessionStorage.getItem("td.source")) return "";
    const from = new URL(document.referrer);
    const ct = from.origin === location.origin ? from.searchParams.get("ct") || "" : "";
    return CT.test(ct) ? ct : "";
  } catch (e) { return ""; }
}
const pageCt = CT.test(params.get("ct") || "") ? params.get("ct") : openerCt();

// The campaign the visitor arrived with: this page's ct, else the first one
// seen in this tab (a visitor who came to the top page with ?ct=x and then
// read a guide still carries x).
const arrivalCt = pageCt
  ? (() => { try { sessionStorage.setItem("td.ct", pageCt); } catch (e) {} return pageCt; })()
  : session("td.ct", () => "");

// Test mode: a local copy, or ?td_test=1 (kept for the rest of the tab, so
// a tester can click through the live site).
if (params.get("td_test") === "1") {
  try { sessionStorage.setItem("td.test", "1"); } catch (e) {}
}
const host = location.hostname;
const testMode =
  location.protocol === "file:" ||
  host === "localhost" || host === "127.0.0.1" || host === "[::1]" ||
  params.get("td_test") === "1" ||
  session("td.test", () => "") === "1";

// The SDK unchanged, except how its request goes out: with keepalive, so a
// signal sent as the visitor leaves for the App Store is not cut off, and as
// text/plain (the endpoint reads the same JSON), which needs no CORS
// preflight; a keepalive request with a preflight is not sent by every
// browser.
class WebTelemetryDeck extends TelemetryDeck {
  _post(body) {
    return fetch(this.target, {
      method: "POST",
      mode: "cors",
      keepalive: true,
      credentials: "omit",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(body),
    });
  }
}

const visitor = session("td.visitor", randomId);
const td = new WebTelemetryDeck({ appID: APP_ID, clientUser: visitor, sessionID: visitor, testMode });

// An address with a file ending other than .html is a program looking for a file.
const notAScreen = /\.[a-z0-9]+$/i.test(pagePath()) && !/\.html?$/i.test(pagePath());

function send(type, payload) {
  if (notAScreen) return Promise.resolve();
  return td.signal(type, payload).catch(() => {});
}

function pagePath() {
  return location.pathname.replace(/\/index\.html$/, "/") || "/";
}

function referrerHost() {
  if (!document.referrer) return "";
  try { return new URL(document.referrer).hostname; } catch (e) { return ""; }
}

function tag(name) {
  const value = params.get(name) || "";
  return TAG.test(value) ? value : "";
}

// A program says so in its user agent, or through navigator.webdriver (set by
// browsers under remote control). One that hides both is not caught here.
function isAutomated() {
  if (navigator.webdriver) return true;
  const ua = navigator.userAgent.replace(/cubot/gi, ""); // a phone maker
  return /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|phantomjs|facebookexternalhit|meta-external|inspectiontool/i.test(ua);
}

// Apps whose built-in browser puts the app's name in the user agent. Order
// matters: Messenger, Threads and Instagram also carry Facebook's marks.
const APPS = [
  ["threads", /Barcelona/],
  ["instagram", /Instagram/],
  ["messenger", /MessengerForiOS|Messenger\/|Orca-Android/],
  ["facebook", /FBAN|FBAV|FB_IAB/],
  ["tiktok", /TikTok|musical_ly|BytedanceWebview/i],
  ["x", /Twitter/],
  ["line", /\bLine\//],
  ["google_app", /\bGSA\//],
  ["pinterest", /Pinterest/],
  ["snapchat", /Snapchat/],
  ["linkedin", /LinkedInApp/],
  ["kakaotalk", /KAKAOTALK/],
  ["naver", /NAVER\(/],
  ["wechat", /MicroMessenger/],
];

function appName() {
  const found = APPS.find(([, mark]) => mark.test(navigator.userAgent));
  return found ? found[0] : "";
}

function reopened() {
  const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  return !!nav && (nav.type === "reload" || nav.type === "back_forward");
}

function findSource() {
  if (isAutomated()) return "automated";
  if (pageCt) return "link_" + pageCt;
  if (tag("utm_source")) return "utm_" + tag("utm_source");
  const from = referrerHost();
  if (from && from !== location.hostname) return "site_" + from;
  // Nothing new on this page: the source the tab started with, if any.
  let first = "";
  try { first = sessionStorage.getItem("td.source") || ""; } catch (e) {}
  if (first) return first;
  if (appName()) return "app_" + appName();
  if (from) return "internal";
  return reopened() ? "reopened" : "unknown";
}

const source = findSource();
try { sessionStorage.setItem("td.source", source); } catch (e) {}

const pageview = { path: pagePath(), language: (navigator.language || "").slice(0, 12), source };
const ref = referrerHost();
if (ref) pageview.referrerHost = ref;
if (pageCt) pageview.ct = pageCt;
if (tag("utm_source")) pageview.utmSource = tag("utm_source");
if (tag("utm_campaign")) pageview.utmCampaign = tag("utm_campaign");
send("web.pageview", pageview);

// App Store links: put the arrival campaign on them, and count the press.

function isAppStore(a) {
  try { return new URL(a.href).hostname === "apps.apple.com"; } catch (e) { return false; }
}

const APPLE_CT_MAX = 30;

function carryCampaign(a) {
  if (!isAppStore(a)) return;
  const url = new URL(a.href);
  const now = url.searchParams.get("ct") || "";
  const ct = (arrivalCt || now).slice(0, APPLE_CT_MAX);
  if (!ct || ct === now) return;
  url.searchParams.set("ct", ct);
  a.href = url.toString();
}

function carryAll() {
  document.querySelectorAll('a[href*="apps.apple.com"]').forEach(carryCampaign);
}
carryAll();
// The first screen may fill its buttons' addresses in its own script; run again
// once the page has settled, in case they changed after this ran.
addEventListener("load", carryAll);

function buttonName(a) {
  const named = a.closest("[data-td-button]");
  if (named) return named.getAttribute("data-td-button");
  const box = a.closest("section, header, footer, aside, dl, div");
  return box && box.className ? String(box.className).split(" ")[0] : "link";
}

// Capture phase, so the signal leaves before the browser starts to navigate.
// The hashed id is already worked out by the page view, so the request
// starts within this click, and keepalive lets it finish after the page goes.
document.addEventListener("click", (event) => {
  const a = event.target.closest && event.target.closest("a[href]");
  if (!a || !isAppStore(a)) return;
  carryCampaign(a);
  const url = new URL(a.href);
  const payload = { path: pagePath(), button: buttonName(a), source };
  const ct = url.searchParams.get("ct");
  if (ct && CT.test(ct)) payload.ct = ct;
  send("web.appstore_click", payload);
}, true);

// The app bar, the QR card and the App Store help live in their own file. A
// failure there never stops the counting above.
import("./get-app.js").catch(() => {});

// The arrangement on the first screen (js/stage.js) says when it was tried.
document.addEventListener("ts:count", (event) => {
  const payload = { path: pagePath(), source };
  if (arrivalCt) payload.ct = arrivalCt;
  send(event.detail.name, payload);
});
