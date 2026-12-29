// The arrangement on the first screen. Drag a stem and Rin answers.
// The shape she looks for is the app's own practice form (tall 10 degrees right,
// middle 42 right, short 28 left), and every remark is one the app really makes.
// Lengths are fixed here; cutting is in the app.
const W = 398, H = 540, OX = 143, OY = 446, SINK = 7.5;
const JA = document.documentElement.lang === "ja";
const NAME = JA ? { cherry: "桜", open: "開いたチューリップ", half: "チューリップ" } : { cherry: "cherry", open: "open tulip", half: "tulip" };
const LIMIT = { cherry: 45, open: 42, half: 42 };
const AIM = { cherry: 10, open: 42, half: -28 };
const OWN = { cherry: 0, open: 3, half: -4, fern: 6 };
const SAY = JA ? {   // the app's own Japanese lines (content/ja/rin.txt), not translations of the ones below
  mirrored: [["sigh", "左右がそっくり同じ。門松ならよかったのに。"], ["cheek", "きれいに二つ折りにできそうですね。"], ["peer", "真ん中に鏡でも立てたの？"], ["folded", "狛犬だって、片方は口を閉じていますよ。"]],
  touching: [["stern", "{a}と{b}で、場所の取り合いです。"], ["cheek", "仲がいいのか悪いのか。とにかく近すぎます。"], ["folded", "べったりくっついて。見ているほうが暑苦しい。"], ["startled", "おしくらまんじゅうでも始めたの？"]],
  upright: [["cheek", "「気をつけ」と号令でもかけたの？"], ["peer", "花ですか。つくしかと思いました。"], ["stern", "証明写真のように固いですね。"]],
  oneWay: [["away", "全部そっちへ傾いて。強風注意報でも出ましたか。"], ["sigh", "何本いけても、向きは1つ。もったいない。"], ["cheek", "そろいもそろって同じ向き。誰か呼んだの？"]],
  direction: [["doubt", "どちらを見ればいいのか、花も私も迷子です。"], ["peer", "どちらへお出かけ？　向きがばらばらです。"], ["cheek", "右だの左だの、話がまとまりませんね。"]],
  almost: [["sigh", "惜しい。いちばんくやしい所です。"], ["doubt", "ほめようとして、やめました。"], ["away", "惜しい。あと一歩が、遠いんですよ。"], ["folded", "あと1か所で、小言がなくなります。"]],
  perfect: [["tea", "言うことがありません。お茶がおいしい。"], ["stern", "くやしい。小言を用意していたのに。"], ["pleased", "これは片づけないで。私が眺めます。"]],
} : {
  mirrored: [["sigh", "Left and right match. So does a coat hanger."], ["cheek", "Very even. Fold it and we have a napkin."], ["peer", "Is there a mirror in the middle of this bowl?"], ["folded", "It matches like a pair of socks. Flowers are not socks."]],
  touching: [["stern", "The {a} and the {b} want the same chair."], ["cheek", "I can hear those two arguing from here."], ["folded", "Too close. Even friends need some air between them."], ["startled", "Is this a hug? It looks painful."]],
  upright: [["cheek", "They stand like people in an elevator."], ["peer", "Flowers or soldiers? I cannot tell from here."], ["stern", "They look ready for a passport photo."]],
  oneWay: [["away", "Everything leans one way. Is it windy in there?"], ["sigh", "So many stems, one opinion."], ["cheek", "They are all looking out of the same window."]],
  direction: [["doubt", "The stems are pointing. I am not sure at what."], ["peer", "Where is everybody going?"], ["cheek", "I asked these stems the way. I got three answers."]],
  almost: [["sigh", "Almost. The word I like least."], ["doubt", "I nearly smiled. Then I looked again."], ["away", "Close. So was the bus I missed this morning."], ["folded", "One more change and I am out of complaints."]],
  perfect: [["tea", "I have nothing to say. Please enjoy the silence."], ["stern", "Annoying. I had a very good complaint ready."], ["pleased", "This may stay on the table. My table."]],
};
const stage = document.querySelector(".stage");
if (stage) {
  const box = document.querySelector(".says"), face = box.querySelector("img"), line = box.querySelector(".line"), fix = box.querySelector(".fix");
  const stems = [...stage.querySelectorAll(":scope > .stem")].map((el) => ({ el, id: el.dataset.stem, len: +el.dataset.len, w: +el.dataset.w, fx: +el.dataset.fx, angle: +el.dataset.angle, copies: [...stage.querySelectorAll(`.onwater [data-copy="${el.dataset.stem}"]`)] }));
  const rad = (a) => (a * Math.PI) / 180;
  function foot(s) {
    const a = rad(s.angle), near = 1 - Math.min(1, s.len / 470), x = OWN[s.id] + 15 * Math.sin(a), y = -3.5 + near * 7.5 + (s.id === "fern" ? 9 : 0);
    return { x: x - Math.tan(a) * SINK * 0.8, y: y + SINK };
  }
  function put(s) {
    const f = foot(s);
    for (const el of [s.el, ...s.copies]) {
      el.style.left = ((OX + f.x - s.fx * s.w) / W) * 100 + "%";
      el.style.top = ((OY + f.y - s.len) / H) * 100 + "%";
      el.style.transform = `rotate(${s.angle}deg)`;
    }
    if (LIMIT[s.id]) {
      s.el.setAttribute("aria-valuenow", Math.round(s.angle));
      s.el.setAttribute("aria-valuetext", JA ? (Math.abs(s.angle) < 3 ? "まっすぐ" : `${s.angle > 0 ? "右" : "左"}へ${Math.abs(Math.round(s.angle))}度`) : Math.abs(s.angle) < 3 ? "upright" : `leaning ${s.angle > 0 ? "right" : "left"} ${Math.abs(Math.round(s.angle))} degrees`);
    }
  }
  const by = (id) => stems.find((s) => s.id === id);
  function judge() {
    const v = ["cherry", "open", "half"].map((id) => ({ id, a: by(id).angle })), order = [...v].sort((p, q) => p.a - q.a);
    const off = v.map((s) => ({ ...s, by: Math.abs(AIM[s.id] - s.a) })).sort((p, q) => q.by - p.by);
    const free = { cherry: 6, open: 6, half: 8 }, wrong = off.filter((s) => s.by > free[s.id]);
    if (!wrong.length) return { key: "perfect" };
    const worst = wrong[0], d = AIM[worst.id] - worst.a, n = NAME[worst.id];
    const lower = worst.a * AIM[worst.id] > 0 && Math.abs(AIM[worst.id]) < Math.abs(worst.a);
    const advice = JA ? (lower ? `${n}が傾きすぎです。もう少し立ててみてください。` : `${n}を${d > 0 ? (worst.a > 3 ? "、もっと右" : "右") : worst.a < -3 ? "、もっと左" : "左"}へ傾けてみてください。`) : lower ? `The ${n} leans too far. Bring it a little more upright.` : d > 0 ? `Lean the ${n} ${worst.a > 3 ? "further right" : "to the right"}.` : `Lean the ${n} ${worst.a < -3 ? "further left" : "to the left"}.`;
    const gap = [[order[0], order[1]], [order[1], order[2]]].sort((p, q) => p[1].a - p[0].a - (q[1].a - q[0].a))[0];
    if (v.every((s) => Math.abs(s.a) < 13)) return { key: "upright", advice };
    if (gap[1].a - gap[0].a < 12) return { key: "touching", advice, a: NAME[gap[0].id], b: NAME[gap[1].id] };
    if (order[0].a > 5 || order[2].a < -5) return { key: "oneWay", advice };
    if (order[0].a < -12 && order[2].a > 12 && Math.abs(order[0].a + order[2].a) < 8) return { key: "mirrored", advice };
    return { key: wrong.length === 1 ? "almost" : "direction", advice };
  }
  const turn = {}; let last = "", solved = false, moves = 0;
  function speak(j) {
    const list = SAY[j.key]; turn[j.key] = j.key in turn ? turn[j.key] + 1 : j.key === last ? 1 : 0; last = j.key;
    const [mood, text] = list[turn[j.key] % list.length];
    face.src = face.src.replace(/rin-\w+/, "rin-" + mood); line.textContent = text.replace("{a}", j.a).replace("{b}", j.b);
    fix.textContent = j.key === "perfect" ? (JA ? "直すところはありません。アプリでは、次の花が待っています。" : "Nothing to fix. In the app, the next bunch is already waiting.") : j.advice;
    box.classList.remove("new"); void box.offsetWidth; box.classList.add("new");
    if (j.key === "perfect" && !solved) { solved = true; count("web.try_solved"); }
  }
  function count(name) { document.dispatchEvent(new CustomEvent("ts:count", { detail: { name, moves } })); }
  function moved() { moves++; if (moves === 1) count("web.try_first"); speak(judge()); }
  turn.mirrored = 0; last = "mirrored";
  stems.forEach(put);

  let held = null;
  const units = (e) => { const r = stage.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W - OX, y: ((e.clientY - r.top) / r.height) * H - OY }; };
  function nearest(p) {
    let best = null;
    for (const s of stems) {
      if (!LIMIT[s.id]) continue;
      const f = foot(s), a = rad(s.angle), dx = Math.sin(a), dy = -Math.cos(a), t = Math.max(30, Math.min(s.len, (p.x - f.x) * dx + (p.y - f.y) * dy));
      const near = Math.hypot(p.x - f.x - dx * t, p.y - f.y - dy * t);
      if (near < 62 && (!best || near < best.near)) best = { s, near };
    }
    return best && best.s;
  }
  const lean = (s, p) => { const f = foot(s); return (Math.atan2(p.x - f.x, Math.max(20, f.y - p.y)) * 180) / Math.PI; };
  stage.addEventListener("pointerdown", (e) => {
    const p = units(e), s = nearest(p); if (!s) return;
    held = { s, from: lean(s, p), start: s.angle, moved: false }; s.el.classList.remove("easing"); s.copies.forEach((c) => c.classList.remove("easing"));
    stage.setPointerCapture(e.pointerId); stage.classList.add("held", "touched"); if (e.pointerType === "mouse") e.preventDefault();
  });
  stage.addEventListener("pointermove", (e) => {
    if (!held) return; const s = held.s, a = held.start + lean(s, units(e)) - held.from, m = LIMIT[s.id];
    s.angle = Math.max(-m, Math.min(m, a)); if (Math.abs(s.angle - held.start) > 1.5) held.moved = true; put(s);
  });
  const drop = () => { if (!held) return; const was = held; held = null; stage.classList.remove("held"); if (was.moved) moved(); };
  stage.addEventListener("pointerup", drop); stage.addEventListener("pointercancel", drop);
  let later = 0;
  for (const s of stems) {
    if (!LIMIT[s.id]) continue;
    s.el.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 3, ArrowUp: 3, ArrowLeft: -3, ArrowDown: -3 }[e.key]; if (!d) return; e.preventDefault();
      s.angle = Math.max(-LIMIT[s.id], Math.min(LIMIT[s.id], s.angle + d)); put(s); stage.classList.add("touched"); clearTimeout(later); later = setTimeout(moved, 600);
    });
  }
  // One small sway, once, so it is clear that the flowers move.
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches) {
    const s = by("open"), all = [s.el, ...s.copies], go = (a) => { if (stage.classList.contains("touched")) return; all.forEach((c) => c.classList.add("easing")); const keep = s.angle; s.angle = a; put(s); s.angle = keep; };
    setTimeout(() => go(s.angle - 7), 1300); setTimeout(() => { if (!stage.classList.contains("touched")) go(s.angle); }, 1950);
  }
}

// Before and after: the line between the two pictures.
for (const c of document.querySelectorAll(".compare")) {
  const i = c.querySelector("input"), set = () => c.style.setProperty("--cut", i.value + "%");
  i.addEventListener("input", set); set();
}
