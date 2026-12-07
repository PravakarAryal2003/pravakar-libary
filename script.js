"use strict";
// Pravakar Library: shared client-side script for all pages.
const BOOKS = [
 {id:1,title:"Nineteen Eighty-Four",author:"George Orwell",genre:"Classic",c:"#8d3b2e",isbn:"9780451524935"},
 {id:2,title:"Dune",author:"Frank Herbert",genre:"Science Fiction",c:"#c58b2b",isbn:"9780441172719"},
 {id:3,title:"The Hobbit",author:"J. R. R. Tolkien",genre:"Fantasy",c:"#2f6b3a",isbn:"9780547928227"},
 {id:4,title:"Pride and Prejudice",author:"Jane Austen",genre:"Classic",c:"#7a4a7a",isbn:"9780141439518"},
 {id:5,title:"Sapiens",author:"Yuval Noah Harari",genre:"History",c:"#2d5d8a",isbn:"9780062316110"},
 {id:6,title:"The Martian",author:"Andy Weir",genre:"Science Fiction",c:"#b5502d",isbn:"9780553418026"},
 {id:7,title:"Educated",author:"Tara Westover",genre:"Memoir",c:"#4a6572",isbn:"9780399590504"},
 {id:8,title:"Clean Code",author:"Robert C. Martin",genre:"Technology",c:"#1b6b5a",isbn:"9780132350884"},
 {id:9,title:"Atomic Habits",author:"James Clear",genre:"Self-help",c:"#a8742a",isbn:"9780735211292"},
 {id:10,title:"The Great Gatsby",author:"F. Scott Fitzgerald",genre:"Classic",c:"#2b7a8c",isbn:"9780743273565"},
 {id:11,title:"Project Hail Mary",author:"Andy Weir",genre:"Science Fiction",c:"#5b3f8c",isbn:"9780593135204"},
 {id:12,title:"The Pragmatic Programmer",author:"Hunt and Thomas",genre:"Technology",c:"#3d4f6b",isbn:"9780135957059"}
];
// Covers are self-created SVGs. Set to true to load real covers from Open Library instead.
const USE_OPEN_LIBRARY = false;
const LOAN_DAYS = 14, DAY = 864e5;
const $ = (s) => document.querySelector(s);
const title = (id) => BOOKS.find(b => b.id === id).title;

// ---- state (saved in localStorage, shared by every page) ----
let state = {loans:{}, reserved:[], seeded:false};
try { state = JSON.parse(localStorage.getItem("lib")) || state; } catch (e) { /* storage blocked */ }
if (!state.seeded) { [2,5,10].forEach(id => state.loans[id] = {due:Date.now() + 5*DAY, other:true}); state.seeded = true; }
const save = () => { try { localStorage.setItem("lib", JSON.stringify(state)); } catch (e) { /* ignore */ } };
const onLoan = (id) => !!state.loans[id];
const mine = (id) => state.loans[id] && !state.loans[id].other;

function say(msg){ const s = $("#status"); if (s) s.textContent = msg; }

// ---- book cards ----
function cover(b, img){
  img.src = `book${b.id}.svg`;
  if (USE_OPEN_LIBRARY) {
    const fallback = img.src;
    img.onerror = () => { img.onerror = null; img.src = fallback; };
    img.src = `https://covers.openlibrary.org/b/isbn/${b.isbn}-M.jpg?default=false`;
  }
}
function card(b){
  const out = onLoan(b.id), el = document.createElement("article");
  el.className = "book"; el.style.setProperty("--c", b.c);
  el.innerHTML = `<img alt="" width="300" height="420" loading="lazy"><h3></h3><p class="by"></p><p>${b.genre}</p><p class="tag ${out?"out":"in"}">${out?"On loan":"Available"}</p><div class="actions"></div>`;
  const img = el.querySelector("img"); img.alt = `Cover of ${b.title}`; cover(b, img);
  el.querySelector("h3").textContent = b.title;
  el.querySelector(".by").textContent = b.author;
  const btn = document.createElement("button");
  if (!out) { btn.textContent = "Borrow"; btn.setAttribute("aria-label", "Borrow " + b.title); btn.onclick = () => borrow(b.id); }
  else if (mine(b.id)) { btn.textContent = "On your loans"; btn.disabled = true; }
  else if (state.reserved.includes(b.id)) { btn.textContent = "Reserved"; btn.disabled = true; }
  else { btn.textContent = "Reserve"; btn.className = "alt"; btn.setAttribute("aria-label", "Reserve " + b.title); btn.onclick = () => reserve(b.id); }
  el.querySelector(".actions").append(btn);
  return el;
}
function borrow(id){ if (onLoan(id)) return; state.loans[id] = {due: Date.now() + LOAN_DAYS*DAY}; save(); refresh(`Borrowed "${title(id)}". Due in ${LOAN_DAYS} days.`); }
function reserve(id){ if (!state.reserved.includes(id)) state.reserved.push(id); save(); refresh(`Reserved "${title(id)}". We will hold it when it is returned.`); }
function giveBack(id){ delete state.loans[id]; save(); refresh(`Returned "${title(id)}".`); }
function renew(id){ state.loans[id].due += 7*DAY; save(); refresh(`Renewed "${title(id)}" for 7 more days.`); }
function cancelRes(id){ state.reserved = state.reserved.filter(x => x !== id); save(); refresh("Reservation cancelled."); }

// ---- catalogue and home shelves ----
function renderShelves(){
  document.querySelectorAll("[data-shelf]").forEach(shelf => {
    let list = BOOKS;
    if (shelf.dataset.shelf === "new") list = BOOKS.slice(-4);
    else if ($("#q")) {
      const q = $("#q").value.trim().toLowerCase(), g = $("#genre").value, a = $("#avail").value;
      list = BOOKS.filter(b => (!q || (b.title + " " + b.author + " " + b.genre).toLowerCase().includes(q)) && (!g || b.genre === g) && (!a || (a === "out") === onLoan(b.id)));
      $("#resultCount").textContent = list.length ? `${list.length} book${list.length > 1 ? "s" : ""} found` : "No books match. Try a different word or clear the filters.";
    }
    shelf.replaceChildren(...list.map(card));
  });
}
function renderLoans(){
  const ids = Object.keys(state.loans).map(Number).filter(mine);
  const badge = $("#loanCount"); if (badge) badge.textContent = ids.length;
  const ul = $("#loanList"), rl = $("#resList"); if (!ul) return;
  const empty = (t) => Object.assign(document.createElement("li"), {textContent:t});
  ul.replaceChildren(...(ids.length ? ids.map(id => {
    const d = state.loans[id].due, late = d < Date.now(), li = document.createElement("li");
    li.innerHTML = `<span><strong></strong><br><span class="${late?"overdue":""}">${late?"Overdue since ":"Due "}${new Date(d).toLocaleDateString("en-AU")}</span></span><span class="actions"></span>`;
    li.querySelector("strong").textContent = title(id);
    const r = Object.assign(document.createElement("button"), {textContent:"Renew", className:"alt", onclick:() => renew(id)});
    const x = Object.assign(document.createElement("button"), {textContent:"Return", onclick:() => giveBack(id)});
    li.querySelector(".actions").append(r, x); return li;
  }) : [empty("No books on loan. Browse the catalogue to borrow one.")]));
  rl.replaceChildren(...(state.reserved.length ? state.reserved.map(id => {
    const li = document.createElement("li"), s = document.createElement("strong"); s.textContent = title(id);
    li.append(s, Object.assign(document.createElement("button"), {textContent:"Cancel", className:"alt", onclick:() => cancelRes(id)})); return li;
  }) : [empty("No reservations.")]));
}
function refresh(msg){ renderShelves(); renderLoans(); if (msg) say(msg); }

// ---- catalogue filters (also reads ?q= from the home page search) ----
if ($("#genre")) {
  [...new Set(BOOKS.map(b => b.genre))].sort().forEach(g => $("#genre").append(new Option(g, g)));
  const q = new URLSearchParams(location.search).get("q"); if (q) $("#q").value = q;
  ["#q","#genre","#avail"].forEach(s => $(s).addEventListener("input", renderShelves));
}

// ---- mobile menu ----
const menuBtn = $("#menuBtn");
if (menuBtn) menuBtn.onclick = () => { const open = $("#nav").classList.toggle("open"); menuBtn.setAttribute("aria-expanded", open); };

// ---- form validation with clear messages ----
function check(form, rules, msgEl, okText){
  if (!form) return;
  form.addEventListener("submit", e => {
    e.preventDefault(); let first = null;
    for (const [id, test, text] of rules) {
      const f = $("#" + id), bad = !test(f.value.trim());
      $("#" + id + "Err").textContent = bad ? text : "";
      f.setAttribute("aria-invalid", bad);
      if (bad && !first) first = f;
    }
    if (first) { first.focus(); $(msgEl).textContent = ""; return; }
    $(msgEl).textContent = okText; form.reset();
  });
}
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
check($("#joinForm"), [["name", v => v.length >= 2, "Enter your full name."], ["email", isEmail, "Enter a valid email, like name@example.com."], ["pass", v => v.length >= 8 && /\d/.test(v), "Use at least 8 characters, including one number."]], "#joinMsg", "Welcome! Your membership has been created (demo only, nothing is sent or stored).");
check($("#contactForm"), [["cname", v => v.length >= 2, "Enter your name."], ["cemail", isEmail, "Enter a valid email address."], ["cmsg", v => v.length >= 10, "Write at least 10 characters."]], "#contactMsg", "Thanks. Your message has been sent (demo only).");

// ---- gallery lightbox ----
const thumbs = [...document.querySelectorAll(".thumb")], box = $("#lightbox");
if (box && thumbs.length) {
  let cur = 0;
  const show = (i) => { cur = (i + thumbs.length) % thumbs.length; const t = thumbs[cur];
    $("#lbImg").src = t.dataset.full; $("#lbImg").alt = t.querySelector("img").alt; $("#lbCap").textContent = t.dataset.cap; };
  thumbs.forEach((t, i) => t.addEventListener("click", () => { show(i); box.showModal(); }));
  $("#lbPrev").onclick = () => show(cur - 1); $("#lbNext").onclick = () => show(cur + 1); $("#lbClose").onclick = () => box.close();
  box.addEventListener("click", e => { if (e.target === box) box.close(); });
  box.addEventListener("keydown", e => { if (e.key === "ArrowLeft") show(cur - 1); if (e.key === "ArrowRight") show(cur + 1); });
}

refresh();
