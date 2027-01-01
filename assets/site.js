// The sales site of Wingg. The page reads without this script; it adds the notes over the first screen and the demos.

// The first screen: place each note in the sky above its tile and draw a line down to it. Only on a wide window:
// on a narrow one the notes stay a list under the screen.
const explained = document.getElementById("explained");
const wide = window.matchMedia("(min-width: 761px)");

function placeNotes() {
  if (!explained) return;
  const wire = explained.querySelector(".wire");
  explained.classList.toggle("placed", wide.matches);
  if (!wide.matches) {
    wire.replaceChildren();
    return;
  }
  const stage = explained.getBoundingClientRect();
  const unit = stage.width / 1320;
  const rows = { 1: 44, 2: 100 };
  let paths = "";
  explained.querySelectorAll(".notes li").forEach((note) => {
    const target = document.getElementById(note.dataset.to).getBoundingClientRect();
    const center = target.left + target.width / 2 - stage.left;
    note.style.top = `${rows[note.dataset.row] * unit}px`;
    const width = note.getBoundingClientRect().width;
    const left = Math.max(16 * unit, Math.min(stage.width - 16 * unit - width, center - width / 2));
    note.style.left = `${left}px`;
    const from = note.offsetTop + note.offsetHeight + 8 * unit;
    const to = target.top - stage.top - 10 * unit;
    paths += `<path d="M${center} ${from} V${to}"/><circle cx="${center}" cy="${to}" r="${3 * unit}"/>`;
  });
  wire.innerHTML = paths;
}

if (explained) {
  // The wings move in when the page opens, so the tiles are measured where they end: without their animation.
  const strip = explained.querySelector(".strip");
  strip.classList.remove("enter");
  placeNotes();
  strip.classList.add("enter");
  new ResizeObserver(() => {
    strip.classList.remove("enter");
    placeNotes();
  }).observe(explained);
}

// With or without Wingg, on both screens.
const spaceStrips = document.querySelectorAll(".js-space");
document.querySelectorAll("button[data-wings]").forEach((button) => {
  button.addEventListener("click", () => {
    spaceStrips.forEach((strip) => { strip.dataset.wings = button.dataset.wings; });
    button.parentElement.querySelectorAll("button").forEach((other) => {
      other.setAttribute("aria-pressed", String(other === button));
    });
  });
});

// The agent's messages: the tile shows each one, and the button answers it and shows the next.
const agentsStrip = document.getElementById("agents-strip");
if (agentsStrip) {
  const tile = agentsStrip.querySelector(".tile.ask");
  // The words are in the language files (app.messages), and the page carries them on the tile.
  const messages = JSON.parse(tile.dataset.messages);
  let index = 0;
  // Only a request has the check. Every message has the button that goes to the terminal.
  const next = () => {
    index = (index + 1) % messages.length;
    const message = messages[index];
    tile.dataset.kind = message.kind;
    tile.querySelector(".says").textContent = message.says;
    tile.querySelector(".detail").textContent = message.detail;
    tile.querySelector(".ok.ring").hidden = !message.asks;
    tile.classList.remove("next");
    void tile.offsetWidth;
    tile.classList.add("next");
  };
  tile.querySelectorAll(".ok").forEach((button) => button.addEventListener("click", next));
}

// Make it yours: the look of the wings and their theme.
const customField = document.getElementById("custom-field");
if (customField) {
  const press = (button) => {
    button.parentElement.querySelectorAll("button").forEach((other) => {
      other.setAttribute("aria-pressed", String(other === button));
    });
  };
  customField.querySelectorAll("button[data-look]").forEach((button) => {
    button.addEventListener("click", () => {
      customField.dataset.look = button.dataset.look;
      press(button);
    });
  });
  customField.querySelectorAll("button[data-anchor]").forEach((button) => {
    button.addEventListener("click", () => {
      customField.dataset.anchor = button.dataset.anchor;
      document.getElementById("anchor-help").textContent = button.dataset.help;
      press(button);
    });
  });
  customField.querySelectorAll("button[data-theme]").forEach((button) => {
    button.addEventListener("click", () => {
      customField.querySelectorAll(".strip").forEach((strip) => { strip.style.cssText = button.dataset.theme; });
      press(button);
    });
  });
}

// The mosaic moves by itself, and you can scroll or drag it sideways. The second run of the row makes the loop.
const galleryRail = document.getElementById("gallery-rail");
if (galleryRail) {
  const gallery = document.getElementById("gallery");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let held = false;
  let drag = null;
  let last = null;
  let place = 0;
  // The page holds the row once, and it is copied here five times. The copies are silent: a screen reader meets
  // each panel once. The place stays inside the third one, so a person can throw the row a long way to
  // either side and still see panels. `turns` counts the loops, so the hills behind go on and do not jump with the row.
  let turns = 0;
  const first = galleryRail.querySelector(".run");
  for (let copy = 0; copy < 5; copy += 1) {
    const run = first.cloneNode(true);
    run.setAttribute("aria-hidden", "true");
    run.querySelectorAll("img").forEach((picture) => { picture.alt = ""; });
    first.parentNode.appendChild(run);
  }
  const runs = galleryRail.querySelectorAll(".run");
  let length = 0;
  const measure = () => { length = runs[1].getBoundingClientRect().left - runs[0].getBoundingClientRect().left; };
  // A finger or a wheel moves the row: `busy` until the row is still again. The row never jumps to its other copy
  // while it is busy. Safari on a phone shows an empty row when the place changes during a throw.
  let touching = false;
  let moved = 0;
  // A finger that rests for 3 seconds does not hold the row for ever, and neither does a touch whose end got lost.
  const busy = () => performance.now() - moved < (touching ? 3000 : 180);
  const hills = () => {
    const far = galleryRail.scrollLeft + turns * length;
    gallery.style.setProperty("--far", (far * 0.18).toFixed(1));
    gallery.style.setProperty("--near", (far * 0.42).toFixed(1));
  };
  const wrap = () => {
    if (!(length > 0)) return;
    // Back into the third copy, by as many whole rows as it takes.
    const rows = Math.floor(galleryRail.scrollLeft / length) - 2;
    if (rows !== 0) {
      galleryRail.scrollLeft -= rows * length;
      turns += rows;
    }
  };
  const start = () => {
    measure();
    if (length > 0 && galleryRail.scrollLeft < length) { galleryRail.scrollLeft += 2 * length; turns -= 2; }
    place = galleryRail.scrollLeft;
    hills();
  };
  start();
  addEventListener("resize", measure);
  addEventListener("load", measure);
  let auto = false;
  const step = (now) => {
    const still = held || drag || calm.matches;
    if (busy()) {
      place = galleryRail.scrollLeft;
    } else if (last !== null) {
      wrap();
      // Keep the place as a fraction: scrollLeft holds whole pixels only.
      if (Math.abs(galleryRail.scrollLeft - place) > 2) place = galleryRail.scrollLeft;
      if (!still) {
        place += ((now - last) / 1000) * 32;
        auto = true;
        galleryRail.scrollLeft = place;
      }
    }
    hills();
    last = now;
    if (inSight) requestAnimationFrame(step);
    else running = false;
  };
  // The row moves only while it is in sight: off the screen it asks for no frames at all.
  let inSight = true;
  let running = true;
  new IntersectionObserver(([entry]) => {
    inSight = entry.isIntersecting;
    if (inSight && !running) {
      running = true;
      last = null;
      requestAnimationFrame(step);
    }
  }).observe(gallery);
  requestAnimationFrame(step);
  // A scroll that the row did not make itself is a person's: a finger, a wheel, a trackpad or the keyboard.
  galleryRail.addEventListener("scroll", () => {
    if (auto) { auto = false; return; }
    moved = performance.now();
  }, { passive: true });
  // A finger lands: the row is still at this moment, so it goes back to the third copy now. Each throw then starts
  // with three rows ahead and two rows behind.
  galleryRail.addEventListener("touchstart", () => { wrap(); place = galleryRail.scrollLeft; touching = true; moved = performance.now(); }, { passive: true });
  galleryRail.addEventListener("touchmove", () => { moved = performance.now(); }, { passive: true });
  const lift = () => { touching = false; moved = performance.now(); };
  galleryRail.addEventListener("touchend", lift, { passive: true });
  galleryRail.addEventListener("touchcancel", lift, { passive: true });
  galleryRail.addEventListener("wheel", () => { moved = performance.now(); }, { passive: true });
  // The row stops only while the pointer is on a widget, not on the space between them.
  // Only a mouse points. A finger that touched a widget must not hold the row after it left.
  galleryRail.addEventListener("pointerover", (event) => { held = event.pointerType === "mouse" && Boolean(event.target.closest(".piece")); });
  gallery.addEventListener("pointerleave", () => { held = false; drag = null; });
  // The keyboard's focus holds the row. A tap also gives focus, and a tap must not hold the row for ever.
  let keys = false;
  addEventListener("keydown", () => { keys = true; });
  addEventListener("pointerdown", () => { keys = false; });
  gallery.addEventListener("focusin", () => { held = keys; });
  gallery.addEventListener("focusout", () => { held = false; });
  // Drag with the mouse. A finger and a trackpad scroll the row by themselves.
  galleryRail.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse") drag = { x: event.clientX, left: galleryRail.scrollLeft };
  });
  galleryRail.addEventListener("pointermove", (event) => {
    if (drag) galleryRail.scrollLeft = drag.left - (event.clientX - drag.x);
  });
  addEventListener("pointerup", () => { drag = null; });
  galleryRail.addEventListener("dragstart", (event) => event.preventDefault());
}

// The reseller (Paddle) takes the payment. Its script loads when the page is at rest, to ask for the prices in the
// visitor's country, or at once when a person presses a buy button. If it cannot load, the page keeps the prices
// it has and a buy button goes where its link says: the price section.
const shop = document.body.dataset;
let checkout = null;

function loadCheckout() {
  checkout ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    script.onload = () => {
      if (shop.paddleEnvironment === "sandbox") Paddle.Environment.set("sandbox");
      Paddle.Initialize({ token: shop.paddleToken });
      resolve(Paddle);
    };
    script.onerror = () => {
      script.remove();
      checkout = null;
      reject(new Error("The checkout did not load"));
    };
    document.head.append(script);
  });
  return checkout;
}

// The prices of the visitor's country, in place of the ones the page came with. Paddle finds the country by the
// visitor's address on the internet. A visitor in Brazil also gets the note that says why the price is lower.
function showLocalPrices() {
  const ids = [...new Set([shop.paddlePrice, shop.paddleListPrice].filter(Boolean))];
  loadCheckout()
    .then((paddle) => paddle.PricePreview({ items: ids.map((priceId) => ({ priceId, quantity: 1 })) }))
    .then(({ data }) => {
      // Whole amounts show no cents. The real is written with a space, and on the Portuguese page so is the
      // dollar, as that page writes it: "US$ 10".
      const dollar = document.documentElement.lang === "pt-BR" ? "US$ " : "$";
      const amounts = {};
      data.details.lineItems.forEach((item) => {
        amounts[item.price.id] = item.formattedTotals.total
          .replace(/[.,]00$/, "").replace(/^R\$(?=\d)/, "R$ ").replace(/^\$(?=\d)/, dollar);
      });
      const paid = amounts[shop.paddlePrice];
      const list = amounts[shop.paddleListPrice];
      if (!paid) return;
      document.querySelectorAll("[data-price]").forEach((place) => { place.textContent = paid; });
      if (list) document.querySelectorAll("[data-list-price]").forEach((place) => { place.textContent = list; });
      // A country with one price for good, launch or not (Brazil): no price struck out, no launch sticker, and
      // the answers that name the launch say the one price.
      if (list && list === paid) {
        document.documentElement.classList.add("flat-price");
        document.querySelectorAll("[data-flat]").forEach((answer) => {
          answer.textContent = answer.dataset.flat.replace("{price}", paid);
        });
      }
      if (data.address?.countryCode === "BR") {
        document.querySelectorAll("[data-brazil]").forEach((note) => { note.hidden = false; });
      }
    })
    .catch(() => {});
}

if (shop.paddleToken && shop.paddlePrice) {
  document.querySelectorAll("[data-buy]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      button.setAttribute("aria-busy", "true");
      loadCheckout()
        .then((paddle) => {
          const language = document.documentElement.lang === "pt-BR" ? "pt-BR" : "en";
          paddle.Checkout.open({
            items: [{ priceId: shop.paddlePrice, quantity: 1 }],
            // The license server writes the email with the key in this language.
            customData: { language },
            ...(shop.paddleDiscount && { discountId: shop.paddleDiscount }),
            settings: { locale: language, variant: "one-page" },
          });
        })
        .catch(() => { location.href = button.href; })
        .finally(() => button.removeAttribute("aria-busy"));
    });
  });
  if (document.querySelector("[data-price]")) {
    (window.requestIdleCallback || ((run) => setTimeout(run, 1)))(showLocalPrices);
  }
}

// The coding agents page. The Agents panel: an answer on a card shows what Wingg did with it.
document.querySelectorAll("#answer-demo [data-say]").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".acard");
    card.querySelector(".said").textContent = button.dataset.say;
    card.classList.add("answered");
  });
});

// The rings of Agent limits: each button shows one state.
const rings = document.getElementById("rings");
if (rings) {
  const picks = rings.querySelectorAll("[data-ring]");
  picks.forEach((pick) => {
    pick.addEventListener("click", () => {
      rings.dataset.state = pick.dataset.ring;
      picks.forEach((other) => other.setAttribute("aria-pressed", String(other === pick)));
    });
  });
}

// The download page: the file starts once the page is loaded. Only a fresh visit starts it: a reload, the back button
// and the change of language do not download the file again.
const download = document.querySelector("[data-download]");
if (download) {
  const visit = performance.getEntriesByType("navigation")[0];
  const fromItself = document.referrer.startsWith(location.origin) && document.referrer.endsWith("/download/");
  if ((!visit || visit.type === "navigate") && !fromItself) {
    // A short wait, so the counter of visits has loaded before the browser asks for the file.
    const start = () => setTimeout(() => { location.href = download.href; }, 800);
    if (document.readyState === "complete") start();
    else addEventListener("load", start, { once: true });
  }
}
