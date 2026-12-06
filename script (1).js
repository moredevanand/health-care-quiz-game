/* =========================================================
   HealthQuest – script.js
   Single-page app: Login -> Home -> Learn -> Quiz -> Result
   Data is stored in the browser (localStorage) – demo only.
   ========================================================= */

const $ = id => document.getElementById(id);

/* ---------------------------------------------------------
   1. DATA
   --------------------------------------------------------- */
const LEARN = {
  hygiene: {
    icon: "🧼", title: "Hygiene",
    tips: [
      "Wash your hands with soap for at least 20 seconds, especially before eating and after using the toilet.",
      "Brush your teeth twice a day and visit a dentist regularly.",
      "Take a bath daily and wear clean clothes to avoid skin infections.",
      "Keep your nails short and clean; don't share towels, combs or personal items."
    ]
  },
  nutrition: {
    icon: "🥗", title: "Nutrition",
    tips: [
      "Eat a balanced diet: carbohydrates for energy, protein for growth and repair, fats in small amounts.",
      "Include fruits, vegetables and whole grains for vitamins, minerals and fibre.",
      "Drink enough clean water every day; limit sugary drinks and junk food.",
      "Don't skip breakfast; it gives energy for the whole day."
    ]
  },
  disease: {
    icon: "🦠", title: "Disease Prevention",
    tips: [
      "Get vaccinated on schedule; vaccines build immunity before you meet the germ.",
      "Cover your mouth with a tissue or your elbow when you cough or sneeze.",
      "Don't let water stagnate around your home; it breeds dengue and malaria mosquitoes.",
      "Drink safe, boiled or filtered water and eat freshly cooked food."
    ]
  },
  lifestyle: {
    icon: "❤️", title: "Healthy Lifestyle",
    tips: [
      "Adults should get at least 150 minutes of moderate physical activity every week.",
      "Sleep 7–9 hours every night to keep your body and mind healthy.",
      "Manage stress with hobbies, walks, breathing exercises or talking to someone you trust.",
      "Avoid tobacco and alcohol, and go for regular health check-ups."
    ]
  }
};

// 10 questions x 10 points = 100
const QUESTIONS = [
  { cat: "Hygiene", q: "Which habit helps prevent the spread of germs?", options: ["Not washing hands", "Washing hands regularly", "Sharing personal items", "Avoiding clean water"], answer: 1, info: "Washing hands with soap removes germs and prevents many infections." },
  { cat: "Nutrition", q: "Which nutrient helps build and repair muscles?", options: ["Sugar", "Salt", "Protein", "Soda"], answer: 2, info: "Protein (dal, eggs, milk, pulses, fish) builds and repairs body tissues." },
  { cat: "Disease Prevention", q: "Which of these diseases can be prevented by vaccination?", options: ["Polio", "Sprain", "Hair fall", "Tooth decay"], answer: 0, info: "Polio, measles, hepatitis B and many others are prevented by vaccines." },
  { cat: "Disease Prevention", q: "What is the best way to reduce dengue mosquitoes at home?", options: ["Keep windows open at night", "Throw garbage outside", "Store water uncovered", "Remove stagnant water"], answer: 3, info: "Dengue mosquitoes breed in stagnant water. Empty coolers, pots and tyres weekly." },
  { cat: "Healthy Lifestyle", q: "How much moderate physical activity is recommended for adults each week?", options: ["30 minutes", "At least 150 minutes", "15 minutes", "No activity needed"], answer: 1, info: "WHO recommends at least 150 minutes of moderate activity per week." },
  { cat: "Hygiene", q: "How often should you brush your teeth?", options: ["Once a week", "Only when it hurts", "Twice a day", "Once a month"], answer: 2, info: "Brushing morning and night prevents cavities and gum disease." },
  { cat: "Nutrition", q: "Which drink is best for staying hydrated?", options: ["Clean water", "Soft drinks", "Energy drinks", "Sweet tea"], answer: 0, info: "Clean water hydrates without extra sugar." },
  { cat: "Disease Prevention", q: "What should you do when you cough or sneeze?", options: ["Do it into your hands", "Face other people", "Hold your breath", "Cover your mouth with a tissue or elbow"], answer: 3, info: "Covering your mouth stops droplets carrying germs from spreading." },
  { cat: "Healthy Lifestyle", q: "How many hours of sleep do most adults need per night?", options: ["3–4 hours", "5–6 hours", "7–9 hours", "12–14 hours"], answer: 2, info: "7–9 hours of sleep supports memory, immunity and mood." },
  { cat: "Nutrition", q: "Which of these is a good source of fibre?", options: ["Chips", "Fruits, vegetables and whole grains", "Candy", "Fried snacks"], answer: 1, info: "Fibre helps digestion and keeps you full for longer." }
];

const BADGES = [
  { min: 90, name: "Health Hero",     icon: "🦸", msg: "Outstanding! You know your health facts like a pro." },
  { min: 70, name: "Health Champion", icon: "🏆", msg: "Great job! Keep learning and inspire others." },
  { min: 40, name: "Health Learner",  icon: "📘", msg: "Good effort! Revisit the Learn page and try again." },
  { min: 0,  name: "Health Beginner", icon: "🌱", msg: "Every expert starts somewhere. Read the tips and try again!" }
];
const getBadge = score => BADGES.find(b => score >= b.min);
const getLevel = total => Math.floor(total / 100) + 1; // +1 level per 100 points

/* ---------------------------------------------------------
   2. STORAGE HELPERS
   --------------------------------------------------------- */
const USERS_KEY = "hq_users";
const SESSION_KEY = "hq_session";
let currentUser = null;

function readJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; }
  catch { return fallback; }
}
const getUsers = () => readJSON(USERS_KEY, []);
const saveUsers = u => localStorage.setItem(USERS_KEY, JSON.stringify(u));

// simple hash so plain passwords aren't stored (demo only – use a server in real apps)
function simpleHash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

// per-user game data (points, best score, last result)
const dataKey = () => "hq_data_" + currentUser.email;
const loadData = () => readJSON(dataKey(), { total: 0, best: 0, played: 0, last: null });
const saveData = d => localStorage.setItem(dataKey(), JSON.stringify(d));

function saveResult(score, correct) {
  const d = loadData();
  d.total += score;
  d.best = Math.max(d.best, score);
  d.played += 1;
  d.last = { score, correct, count: QUESTIONS.length };
  saveData(d);
}

/* ---------------------------------------------------------
   3. VIEW NAVIGATION
   --------------------------------------------------------- */
const VIEWS = ["auth", "home", "learn", "quiz", "result"];

function go(name) {
  if (!currentUser && name !== "auth") name = "auth";
  VIEWS.forEach(v => $("view-" + v).classList.toggle("hidden", v !== name));
  $("navbar").classList.toggle("hidden", name === "auth");
  document.querySelectorAll(".nav-links a").forEach(a => a.classList.toggle("active", a.dataset.go === name));
  window.scrollTo(0, 0);

  if (name === "home") renderHome();
  if (name === "quiz") startQuiz();
  if (name === "result") renderResult();
}

// any element with data-go="viewName" navigates
document.addEventListener("click", e => {
  const el = e.target.closest("[data-go]");
  if (el) { e.preventDefault(); go(el.dataset.go); }
});

/* ---------------------------------------------------------
   4. LOGIN / REGISTER
   --------------------------------------------------------- */
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function setError(input, message) {
  const field = input.closest(".field");
  field.classList.toggle("invalid", !!message);
  field.querySelector(".error").textContent = message || "";
  return !message;
}
function showMsg(el, text, type) { el.textContent = text; el.className = "form-msg " + type; }

function switchTab(name) {
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === name));
  $("loginForm").classList.toggle("hidden", name !== "login");
  $("registerForm").classList.toggle("hidden", name !== "register");
}
document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => switchTab(t.dataset.tab)));

document.querySelectorAll(".toggle-pass").forEach(btn => {
  btn.addEventListener("click", () => {
    const input = btn.previousElementSibling;
    input.type = input.type === "password" ? "text" : "password";
  });
});

$("registerForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("regName"), email = $("regEmail"), pass = $("regPass"), confirm = $("regConfirm");

  const ok = [
    setError(name, name.value.trim().length < 2 ? "Enter your name (min 2 characters)" : ""),
    setError(email, !emailRegex.test(email.value.trim()) ? "Enter a valid email" : ""),
    setError(pass, pass.value.length < 6 ? "Password must be at least 6 characters" : ""),
    setError(confirm, confirm.value !== pass.value ? "Passwords do not match" : "")
  ].every(Boolean);
  if (!ok) return;

  const users = getUsers();
  const emailVal = email.value.trim().toLowerCase();
  if (users.some(u => u.email === emailVal)) {
    showMsg($("registerMsg"), "This email is already registered.", "err");
    return;
  }
  users.push({ name: name.value.trim(), email: emailVal, password: simpleHash(pass.value) });
  saveUsers(users);

  showMsg($("registerMsg"), "Account created! Please login.", "ok");
  $("registerForm").reset();
  setTimeout(() => {
    switchTab("login");
    $("loginEmail").value = emailVal;
    $("registerMsg").textContent = "";
  }, 900);
});

$("loginForm").addEventListener("submit", e => {
  e.preventDefault();
  const email = $("loginEmail"), pass = $("loginPass");

  const ok = [
    setError(email, !emailRegex.test(email.value.trim()) ? "Enter a valid email" : ""),
    setError(pass, pass.value.length === 0 ? "Enter your password" : "")
  ].every(Boolean);
  if (!ok) return;

  const user = getUsers().find(
    u => u.email === email.value.trim().toLowerCase() && u.password === simpleHash(pass.value)
  );
  if (!user) { showMsg($("loginMsg"), "Invalid email or password.", "err"); return; }

  currentUser = { name: user.name, email: user.email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));
  $("userName").textContent = currentUser.name;
  $("loginForm").reset();
  $("loginMsg").textContent = "";
  go("home");
});

$("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem(SESSION_KEY);
  currentUser = null;
  go("auth");
});

/* ---------------------------------------------------------
   5. HOME
   --------------------------------------------------------- */
function renderHome() {
  const d = loadData();
  $("statLevel").textContent = getLevel(d.total);
  $("statPoints").textContent = d.total;
  $("statBest").textContent = d.best;
  $("statPlayed").textContent = d.played;
}

/* ---------------------------------------------------------
   6. LEARN
   --------------------------------------------------------- */
function showCategory(key) {
  const c = LEARN[key];
  $("tipsTitle").textContent = `${c.icon} ${c.title}`;
  $("tipsList").innerHTML = "";
  c.tips.forEach(t => {
    const li = document.createElement("li");
    li.textContent = t;
    $("tipsList").appendChild(li);
  });
  document.querySelectorAll(".cat-card").forEach(el => el.classList.toggle("active", el.dataset.key === key));
}

Object.keys(LEARN).forEach(key => {
  const btn = document.createElement("button");
  btn.className = "cat-card";
  btn.dataset.key = key;
  btn.innerHTML = `<span>${LEARN[key].icon}</span>${LEARN[key].title}`;
  btn.addEventListener("click", () => showCategory(key));
  $("catGrid").appendChild(btn);
});
showCategory("hygiene");

/* ---------------------------------------------------------
   7. QUIZ
   --------------------------------------------------------- */
const POINTS_PER_QUESTION = 10;
let qIndex = 0, score = 0, correctCount = 0, answered = false;

function startQuiz() {
  qIndex = 0; score = 0; correctCount = 0;
  $("score").textContent = 0;
  loadQuestion();
}

function loadQuestion() {
  answered = false;
  const q = QUESTIONS[qIndex];

  $("counter").textContent = `Question ${qIndex + 1} / ${QUESTIONS.length}`;
  $("category").textContent = q.cat;
  $("bar").style.width = (qIndex / QUESTIONS.length) * 100 + "%";
  $("question").textContent = q.q;
  $("feedback").classList.add("hidden");
  $("nextBtn").disabled = true;
  $("nextBtn").textContent = qIndex === QUESTIONS.length - 1 ? "Finish ✔" : "Next ➜";

  const box = $("options");
  box.innerHTML = "";
  q.options.forEach((text, i) => {
    const btn = document.createElement("button");
    btn.className = "option";
    btn.innerHTML = `<b>${"ABCD"[i]}</b><span></span>`;
    btn.querySelector("span").textContent = text;
    btn.addEventListener("click", () => checkAnswer(i));
    box.appendChild(btn);
  });
}

function checkAnswer(choice) {
  if (answered) return;
  answered = true;
  const q = QUESTIONS[qIndex];
  const buttons = document.querySelectorAll(".option");

  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === q.answer) b.classList.add("correct");
  });

  let prefix;
  if (choice === q.answer) {
    score += POINTS_PER_QUESTION;
    correctCount++;
    $("score").textContent = score;
    prefix = "✅ Correct! ";
  } else {
    buttons[choice].classList.add("wrong");
    prefix = "❌ Wrong. ";
  }
  $("feedback").textContent = prefix + q.info;
  $("feedback").classList.remove("hidden");
  $("nextBtn").disabled = false;
}

$("nextBtn").addEventListener("click", () => {
  qIndex++;
  if (qIndex < QUESTIONS.length) {
    loadQuestion();
  } else {
    saveResult(score, correctCount);
    go("result");
  }
});

/* ---------------------------------------------------------
   8. RESULT
   --------------------------------------------------------- */
function renderResult() {
  const d = loadData();
  if (!d.last) {
    $("resultCard").classList.add("hidden");
    $("emptyCard").classList.remove("hidden");
    return;
  }
  $("resultCard").classList.remove("hidden");
  $("emptyCard").classList.add("hidden");

  const { score, correct, count } = d.last;
  const badge = getBadge(score);
  const percent = Math.round((correct / count) * 100);

  $("badgeIcon").textContent = badge.icon;
  $("badgeName").textContent = badge.name;
  $("scoreText").textContent = `${score}/100`;
  $("rPoints").textContent = score;
  $("rBadge").textContent = badge.name;
  $("rLevel").textContent = getLevel(d.total);
  $("rCorrect").textContent = `${correct}/${count}`;
  $("progText").textContent = percent + "%";
  $("badgeMsg").textContent = badge.msg;

  $("progBar").style.width = "0";
  setTimeout(() => ($("progBar").style.width = percent + "%"), 150);
}

/* ---------------------------------------------------------
   9. START – restore session if user was already logged in
   --------------------------------------------------------- */
(function init() {
  const saved = readJSON(SESSION_KEY, null);
  if (saved && getUsers().some(u => u.email === saved.email)) {
    currentUser = saved;
    $("userName").textContent = currentUser.name;
    go("home");
  } else {
    go("auth");
  }
})();
