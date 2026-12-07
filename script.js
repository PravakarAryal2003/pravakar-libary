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
const USE_OPEN_LIBRARY = false;
const LOAN_DAYS = 14, DAY = 864e5;
const $ = (s) => document.querySelector(s);
const title = (id) => BOOKS.find(b => b.id === id).title;

let state = {loans:{}, reserved:[], seeded:false};
try { state = JSON.parse(localStorage.getItem("lib")) || state; } catch (e) { /* storage blocked */ }
if (!state.seeded) { [2,5,10].forEach(id => state.loans[id] = {due:Date.now() + 5*DAY, other:true}); state.seeded = true; }
const save = () => { try { localStorage.setItem("lib", JSON.stringify(state)); } catch (e) { /* ignore */ } };
const onLoan = (id) => !!state.loans[id];
const mine = (id) => state.loans[id] && !state.loans[id].other;

function say(msg){ const s = $("#status"); if (s) s.textContent = msg; }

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
  el.className = "book";
