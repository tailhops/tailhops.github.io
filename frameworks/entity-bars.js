// Bars for the entity popularity chart (#entity-popularity), one Wikidata entity per bar.
// Data: frameworks/entity-bars.json, built by frameworks/build-entity-bars.mjs.
{
const plot = document.querySelector(".entity-plot");
const group = plot?.querySelector(".entity-bars");
const tip = plot?.querySelector(".entity-tip");
const NS = "http://www.w3.org/2000/svg";
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const short = new Intl.NumberFormat("en-US", {notation: "compact", maximumFractionDigits: 1});
const count = n => short.format(n).replace("K", "k");
const wiki = qid => `https://www.wikidata.org/wiki/Special:GoToLinkedPage/enwiki/${qid}`;

async function draw() {
  const {n, max, bars} = await (await fetch("frameworks/entity-bars.json")).json();
  const x = rank => 1000 * rank / (n - 1);
  const y = views => 1000 * (1 - (views / max) ** 0.25);
  const rects = bars.map(([start, end, , , views]) => {
    const r = document.createElementNS(NS, "rect");
    const left = x(start), width = x(end) - left;
    r.setAttribute("x", left + width * 0.1);
    r.setAttribute("width", width * 0.8);
    r.setAttribute("y", y(views));
    r.setAttribute("height", 1000 - y(views));
    group.append(r);
    return r;
  });

  let active = null;
  function show(i) {
    if (i === active) return;
    if (active != null) rects[active].classList.remove("is-active");
    active = i;
    if (i == null) { tip.hidden = true; return; }
    rects[i].classList.add("is-active");
    const [start, end, rank, name, views] = bars[i];
    tip.innerHTML = `<b>${esc(name)}</b><span>${count(views)} views · #${(rank + 1).toLocaleString("en-US")}</span>`;
    tip.hidden = false;
    // Centre the tooltip over the bar, keep it inside the plot, and sit it above the bar's top.
    const box = plot.getBoundingClientRect();
    const centre = box.width * (x(start) + x(end)) / 2000;
    const half = tip.offsetWidth / 2;
    tip.style.left = Math.min(Math.max(centre, half), box.width - half) + "px";
    tip.style.top = Math.max(box.height * y(views) / 1000, tip.offsetHeight + 8) + "px";
  }
  const barAt = clientX => {
    const box = plot.getBoundingClientRect();
    const rank = (clientX - box.left) / box.width * (n - 1);
    const i = bars.findIndex(([start, end]) => rank >= start && rank < end);
    return i < 0 ? null : i;
  };
  const open = i => { if (i != null) window.open(wiki(bars[i][5]), "_blank", "noopener"); };

  plot.addEventListener("pointermove", e => {
    if (e.target.closest(".entity-name")) { show(null); return; }
    show(barAt(e.clientX));
  });
  plot.addEventListener("pointerleave", () => show(null));
  plot.addEventListener("click", e => {
    if (e.target.closest("a")) return;
    open(barAt(e.clientX));
  });
  plot.addEventListener("keydown", e => {
    const step = {ArrowRight: 1, ArrowLeft: -1, End: Infinity, Home: -Infinity}[e.key];
    if (step != null) {
      e.preventDefault();
      show(Math.min(bars.length - 1, Math.max(0, (active ?? (step > 0 ? -1 : bars.length)) + step)));
    } else if (e.key === "Enter" && active != null) {
      open(active);
    } else if (e.key === "Escape") {
      show(null);
    }
  });
  plot.addEventListener("blur", () => show(null));
}

if (plot && group && tip) draw().catch(err => console.error("entity bars:", err));
}
