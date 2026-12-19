// ---------- settings you can change ----------
const nextPage = "index2.html";  // <-- fallback page (the button's own link is used first)
const wheelSpeed = 0.35;         // mouse wheel / trackpad: 1 = normal, lower = slower
const touchSpeed = 0.4;          // phone / tablet swipe: 1 = normal, lower = slower
const glide = 0.06;              // lower = longer, floatier glide

// ---------- background music ----------
const music = new Audio("audio1.mp3");   // put audio1.mp3 in this same folder
music.addEventListener("error", function () {});   // no audio file yet? stay silent, no error
music.loop = true;
music.volume = 0.6;   // 0 to 1

// ---------- slow scrolling (wheel + touch) ----------
let entered = false;   // scrolling is locked until the visitor clicks "enter"
let targetY = 0;
let currentY = 0;
let gliding = false;

function maxScroll() {
    return document.documentElement.scrollHeight - window.innerHeight;
}

function glideStep() {
    const diff = targetY - currentY;
    if (Math.abs(diff) < 0.5) {
        currentY = targetY;
        window.scrollTo(0, currentY);
        gliding = false;
        return;
    }
    currentY += diff * glide;
    window.scrollTo(0, currentY);
    requestAnimationFrame(glideStep);
}

function slowScrollTo(y) {
    targetY = Math.max(0, Math.min(maxScroll(), y));
    if (!gliding) {
        gliding = true;
        requestAnimationFrame(glideStep);
    }
}

function syncFromWindow() {
    if (!gliding) {
        currentY = window.scrollY;
        targetY = currentY;
    }
}

// mouse wheel / trackpad
window.addEventListener("wheel", function (e) {
    if (e.ctrlKey) return;   // let pinch / ctrl+wheel zoom work
    e.preventDefault();
    if (!entered) return;
    syncFromWindow();
    slowScrollTo(targetY + e.deltaY * wheelSpeed);
}, { passive: false });

// phone / tablet swipe
let touchLastY = 0;
let touchLastT = 0;
let touchVel = 0;

window.addEventListener("touchstart", function (e) {
    if (!entered) return;
    touchLastY = e.touches[0].clientY;
    touchLastT = performance.now();
    touchVel = 0;
    syncFromWindow();
}, { passive: true });

window.addEventListener("touchmove", function (e) {
    e.preventDefault();   // stops the normal fast scrolling
    if (!entered) return;
    const y = e.touches[0].clientY;
    const now = performance.now();
    const dy = touchLastY - y;
    touchVel = dy / Math.max(1, now - touchLastT);   // px per ms
    touchLastY = y;
    touchLastT = now;
    syncFromWindow();
    slowScrollTo(targetY + dy * touchSpeed);
}, { passive: false });

window.addEventListener("touchend", function () {
    if (!entered) return;
    // a small slow drift after the finger lifts
    slowScrollTo(targetY + touchVel * touchSpeed * 250);
});

// keep in sync if the page is moved some other way (scrollbar drag, keys)
window.addEventListener("scroll", syncFromWindow);

// ---------- enter screen (the click lets the music play) ----------
document.addEventListener("DOMContentLoaded", function () {
    const screen = document.createElement("div");
    screen.id = "enter-screen";
    screen.textContent = "click to enter";
    document.body.appendChild(screen);
    document.body.style.overflow = "hidden";   // no scrolling until entered

    screen.addEventListener("click", function () {
        music.play().catch(function (err) {
            console.log("music error:", err);
        });
        screen.remove();
        document.body.style.overflow = "";
        entered = true;
    });
});

// ---------- the scattered eyes (adjusts to phone, tablet, laptop, widescreen) ----------
const gifs = [
    "https://media1.tenor.com/m/4QYDTI8lVcUAAAAC/eye-dark-eye.gif",
    "https://media1.tenor.com/m/bCNb1ZLPFoMAAAAC/creepy.gif",
    "https://media1.tenor.com/m/nUbVstoJH1IAAAAC/eye-look.gif",
    "https://media1.tenor.com/m/ecW4FRDIU50AAAAC/hole-in.gif"
];

function buildScatter() {
    const eyesBox = document.getElementById("eyes");
    const firstEyes = document.querySelectorAll("#eyes img");
    const bottomZone = document.getElementById("bottom-zone");

    const w = window.innerWidth;
    const size = firstEyes[0].offsetWidth;     // eye size comes from the css
    const zoneHeight = eyesBox.clientHeight;   // zone height comes from the css

    // how many eyes fit across, depending on the screen
    // (worked out from the screen width and the eye size, so every screen size gets a fitting amount)
    const slots = Math.max(5, Math.floor(w / (size * 2.4)));
    const maxPerRow = Math.max(2, Math.floor(w / (size * 5.5)));

    // scatter the 7 eyes that are already in the html
    const sizePct = size / w * 100;
    const slotWidth = 100 / firstEyes.length;
    const columns = [];
    for (let c = 0; c < firstEyes.length; c++) columns.push(c);
    columns.sort(() => Math.random() - 0.5);

    firstEyes.forEach(function (img, i) {
        img.style.left = (columns[i] * slotWidth + Math.random() * Math.max(0, slotWidth - sizePct - 0.5)) + "%";
        img.style.top = Math.random() * (zoneHeight - size) + "px";
    });

    // scatter the extra gifs further down
    const rows = 40;
    const rowHeight = size * 2.6;
    const rowsPerStep = 8;

    const old = document.getElementById("words");
    if (old) old.remove();

    const field = document.createElement("div");
    field.id = "words";
    field.style.height = rows * rowHeight + "px";

    for (let r = 0; r < rows; r++) {
        const count = Math.min(maxPerRow, 1 + Math.floor(r / rowsPerStep));

        const picks = [];
        for (let s = 0; s < slots; s++) picks.push(s);
        picks.sort(() => Math.random() - 0.5);

        picks.slice(0, count).forEach(function (slot) {
            const img = document.createElement("img");
            img.src = gifs[Math.floor(Math.random() * gifs.length)];
            img.className = "scatter-eye";
            img.style.left = (slot * (100 / slots) + Math.random() * 3) + "%";
            img.style.top = (r * rowHeight + Math.random() * rowHeight * 0.45) + "px";
            field.appendChild(img);
        });
    }

    // put the scattered eyes BEFORE the button, so the button stays at the very bottom
    document.body.insertBefore(field, bottomZone);
}

document.addEventListener("DOMContentLoaded", function () {
    buildScatter();

    // rebuild if the screen width changes (rotating a phone, resizing the window)
    let lastWidth = window.innerWidth;
    let resizeTimer;
    window.addEventListener("resize", function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            if (window.innerWidth !== lastWidth) {
                lastWidth = window.innerWidth;
                buildScatter();
            }
        }, 250);
    });

    // ---- the eerie button: fades to black, then goes to the next page ----
    let leaving = false;
    document.getElementById("eerie-btn").addEventListener("click", function (e) {
        e.preventDefault();   // the link inside the page must wait for the fade
        if (leaving) return;
        leaving = true;
        const link = this.closest("a");
        const target = link ? link.href : nextPage;
        document.body.style.transition = "opacity 1.2s";
        document.body.style.opacity = "0";
        setTimeout(function () {
            window.location.href = target;
        }, 1200);
    });
});