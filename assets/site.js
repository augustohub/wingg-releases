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
  const messages = [
    { says: "Claude wants your OK", detail: "Run the pending migrations", icon: "check" },
    { says: "Claude has a question", detail: "Which database should the tests use?", icon: "term" },
    { says: "Claude hit an error", detail: "I hit the rate limit. Try again in a minute.", icon: "term" },
    { says: "Claude is done", detail: "All 214 tests pass in Note.swift.", icon: "term" },
  ];
  const tile = agentsStrip.querySelector(".tile.ask");
  let index = 0;
  // Only a request has the check. Every message has the button that goes to the terminal.
  const next = () => {
    index = (index + 1) % messages.length;
    const message = messages[index];
    tile.querySelector(".says").textContent = message.says;
    tile.querySelector(".detail").textContent = message.detail;
    tile.querySelector(".ok.ring").hidden = message.icon !== "check";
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
  const pause = document.getElementById("gallery-pause");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let held = false;
  let drag = null;
  let last = null;
  let place = 0;
  // The row is drawn six times. The place stays inside the third one, so a person can throw the row a long way to
  // either side and still see panels. `turns` counts the loops, so the hills behind go on and do not jump with the row.
  let turns = 0;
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
    const still = held || drag || calm.matches || gallery.classList.contains("paused");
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
    requestAnimationFrame(step);
  };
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
  pause.addEventListener("click", () => {
    const paused = gallery.classList.toggle("paused");
    pause.setAttribute("aria-pressed", String(paused));
    pause.textContent = paused ? pause.dataset.play : pause.dataset.pause;
  });
}
