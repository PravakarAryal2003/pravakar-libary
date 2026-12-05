"use strict";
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
const LOAN_DAYS = 14;
const $ = (s) => document.querySelector(s);


let state = {loans:{}, reserved:[], seeded:false};
try { state = JSON.parse(localStorage.getItem("lib")) || state; } catch (e) {}
if (!state.seeded) { 
  [2,5,10].forEach(id => state.loans[id] = {due:Date.now() + 5*864e5, other:true});
  state.seeded = true;
}
function save(){ try { localStorage.setItem("lib", JSON.stringify(state)); } catch (e) {} }

const onLoan = (id) => !!state.loans[id];
const mine = (id) => state.loans[id] && !state.loans[id].other;

function loadCover(b, img) {
  const fallback = `images/book${b.id}.svg`;
  img.onerror = () => { img.onerror = null; img.src = fallback; };
  img.src = `https://covers.openlibrary.org/b/isbn/${b.isbn}-M.jpg?default=false`;
}

function card(b){
  const out = onLoan(b.id);
  const el = document.createElement("article");
  el.className = "book"; el.style.setProperty("--c", b.c);
  el.innerHTML = `<img src="images/book${b.id}.svg" alt="Cover of ${b.title}" width="300" height="420" loading="lazy"><h3></h3><p></p><p>${b.genre}</p>
    <p class="tag ${out?"out":"in"}">${out?"On loan":"Available"}</p><div class="actions"></div>`;
  el.querySelector("h3").textContent = b.title;
  el.querySelectorAll("p")[0].textContent = b.author;
  const act = el.querySelector(".actions");
  const btn = document.createElement("button");
  if (!out) { btn.textContent = "Borrow"; btn.setAttribute("aria-label", "Borrow " + b.title); btn.onclick = () => borrow(b.id); }
  else if (mine(b.id)) { btn.textContent = "On your loans"; btn.disabled = true; }
  else if (state.reserved.includes(b.id)) { btn.textContent = "Reserved"; btn.disabled = true; }
  else { btn.textContent = "Reserve"; btn.className = "alt"; btn.setAttribute("aria-label", "Reserve " + b.title); btn.onclick = () => reserve(b.id); }
  act.append(btn);
  loadCover(b, el.querySelector("img"));
  return el;
}

function borrow(id){
  if (onLoan(id)) return;
  state.loans[id] = {due: Date.now() + LOAN_DAYS*864e5};
  save(); refresh(`Borrowed "${title(id)}". Due in ${LOAN_DAYS} days.`);
}
function reserve(id){
  if (!state.reserved.includes(id)) state.reserved.push(id);
  save(); refresh(`Reserved "${title(id)}". We will hold it when it is returned.`);
}
function giveBack(id){ delete state.loans[id]; save(); refresh(`Returned "${title(id)}".`); }
function renew(id){ state.loans[id].due += 7*864e5; save(); refresh(`Renewed "${title(id)}" for 7 more days.`); }
function cancelRes(id){ state.reserved = state.reserved.filter(x => x !== id); save(); refresh("Reservation cancelled."); }
const title = (id) => BOOKS.find(b => b.id === id).title;

function renderCatalogue(){
  const q = $("#q").value.trim().toLowerCase(), g = $("#genre").value, a = $("#avail").value;
  const list = BOOKS.filter(b =>
    (!q || (b.title + " " + b.author + " " + b.genre).toLowerCase().includes(q)) &&
    (!g || b.genre === g) && (!a || (a === "out") === onLoan(b.id)));
  const shelf = $("#shelf"); shelf.replaceChildren(...list.map(card));
  $("#resultCount").textContent = list.length ? `${list.length} book${list.length>1?"s":""} found` : "No books match. Try a different word or clear the filters.";
}
function renderLoans(msg){
  if (msg) $("#loanMsg").textContent = msg;
  const ids = Object.keys(state.loans).map(Number).filter(mine);
  $("#loanCount").textContent = ids.length;
  $("#loanList").replaceChildren(...(ids.length ? ids.map(id => {
    const d = state.loans[id].due, late = d < Date.now();
    const li = document.createElement("li");
    li.innerHTML = `<span><strong></strong><br><span class="${late?"overdue":""}">${late?"Overdue since ":"Due "}${new Date(d).toLocaleDateString("en-AU")}</span></span><span class="actions"></span>`;
    li.querySelector("strong").textContent = title(id);
    const r = document.createElement("button"); r.textContent = "Renew"; r.className = "alt"; r.onclick = () => renew(id);
    const x = document.createElement("button"); x.textContent = "Return"; x.onclick = () => giveBack(id);
    li.querySelector(".actions").append(r, x); return li;
  }) : [Object.assign(document.createElement("li"), {textContent:"No books on loan. Browse the catalogue to borrow one."})]));
  $("#resList").replaceChildren(...(state.reserved.length ? state.reserved.map(id => {
    const li = document.createElement("li");
    li.innerHTML = `<strong></strong>`; li.firstChild.textContent = title(id);
    const x = document.createElement("button"); x.textContent = "Cancel"; x.className = "alt"; x.onclick = () => cancelRes(id);
    li.append(x); return li;
  }) : [Object.assign(document.createElement("li"), {textContent:"No reservations."})]));
}
function refresh(msg){
  renderCatalogue(); renderLoans(msg);
  $("#newShelf").replaceChildren(...BOOKS.slice(-4).map(card));
}


const genres = [...new Set(BOOKS.map(b => b.genre))].sort();
genres.forEach(g => $("#genre").append(new Option(g, g)));
["#q","#genre","#avail"].forEach(s => $(s).addEventListener("input", renderCatalogue));
$("#heroSearch").addEventListener("submit", e => { e.preventDefault(); $("#q").value = $("#heroQ").value; location.hash = "catalogue"; renderCatalogue(); });


function route(){
  const id = location.hash.slice(1) || "home";
  const target = document.getElementById(id);
  const ok = target && target.classList.contains("view") ? id : "home";
  document.querySelectorAll(".view").forEach(v => v.hidden = v.id !== ok);
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + ok));
  document.title = ok[0].toUpperCase() + ok.slice(1) + " | Pravakar Library";
  $("#nav").classList.remove("open"); $("#menuBtn").setAttribute("aria-expanded", "false");
  $("#main").focus({preventScroll:true}); window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);
$("#menuBtn").onclick = () => { const o = $("#nav").classList.toggle("open"); $("#menuBtn").setAttribute("aria-expanded", o); };


function check(form, rules, msgEl, okText){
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
const email = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
check($("#joinForm"), [
  ["name", v => v.length >= 2, "Enter your full name."],
  ["email", email, "Enter a valid email, like name@example.com."],
  ["pass", v => v.length >= 8 && /\d/.test(v), "Use at least 8 characters, including one number."]
], "#joinMsg", "Welcome! Your membership has been created (demo only, nothing is sent).");
check($("#contactForm"), [
  ["cname", v => v.length >= 2, "Enter your name."],
  ["cemail", email, "Enter a valid email address."],
  ["cmsg", v => v.length >= 10, "Write at least 10 characters."]
], "#contactMsg", "Thanks. Your message has been sent (demo only).");

refresh(); route();