import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://aqjnziohauffabqwnlyl.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_7t_Ed8FIKYYVMtcg8WIqQQ_8XMMc7n3";

// باسورد الشخص العادي (أعضاء الفرقة)
const MEMBER_PASSCODE = "mobtad2";

// باسورد القائد
const LEADER_PASSCODE = "boka123";

const gateScreen = document.getElementById("gateScreen");
const appWorkspace = document.getElementById("appWorkspace");
const leaderComposer = document.getElementById("leaderComposer");

const openMemberLoginBtn = document.getElementById("openMemberLoginBtn");
const openLeaderLoginBtn = document.getElementById("openLeaderLoginBtn");

const memberAuthBox = document.getElementById("memberAuthBox");
const memberPasswordInput = document.getElementById("memberPassword");
const confirmMemberBtn = document.getElementById("confirmMemberBtn");
const memberAuthError = document.getElementById("memberAuthError");

const leaderAuthBox = document.getElementById("leaderAuthBox");
const leaderNameInput = document.getElementById("leaderNameInput");
const leaderPasswordInput = document.getElementById("leaderPassword");
const confirmLeaderBtn = document.getElementById("confirmLeaderBtn");
const leaderAuthError = document.getElementById("leaderAuthError");

const switchRoleBtn = document.getElementById("switchRoleBtn");
const logoutLeaderBtn = document.getElementById("logoutLeaderBtn");
const addEntryBtn = document.getElementById("addEntryBtn");

const roleBadge = document.getElementById("roleBadge");
const entriesList = document.getElementById("entriesList");
const entriesCount = document.getElementById("entriesCount");

let currentRole = sessionStorage.getItem("kashaf_role") || null;
let currentLeaderName = sessionStorage.getItem("kashaf_leader_name") || "";

let supabase = null;
try {
  if (SUPABASE_URL.startsWith("http") && SUPABASE_ANON_KEY.length > 20) {
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
} catch (err) {
  console.error("Supabase init error:", err);
}

function triggerShake(element) {
  element.classList.remove("shake");
  void element.offsetWidth;
  element.classList.add("shake");
}

function applyRoleUI() {
  if (!currentRole) {
    gateScreen.classList.remove("hidden");
    appWorkspace.classList.add("hidden");
    roleBadge.textContent = "اختيار الدور";
    roleBadge.classList.remove("leader-active");
    return;
  }

  gateScreen.classList.add("hidden");
  appWorkspace.classList.remove("hidden");

  if (currentRole === "leader") {
    leaderComposer.classList.remove("hidden");
    roleBadge.textContent = `قائد: ${currentLeaderName || "قائد"}`;
    roleBadge.classList.add("leader-active");
  } else {
    leaderComposer.classList.add("hidden");
    roleBadge.textContent = "شخص عادي • قراءة فقط";
    roleBadge.classList.remove("leader-active");
  }

  loadGuide();
}

function setRole(role, leaderName = "") {
  currentRole = role;
  currentLeaderName = role === "leader" ? leaderName : "";

  if (role) {
    sessionStorage.setItem("kashaf_role", role);
  } else {
    sessionStorage.removeItem("kashaf_role");
  }

  if (currentLeaderName) {
    sessionStorage.setItem("kashaf_leader_name", currentLeaderName);
  } else {
    sessionStorage.removeItem("kashaf_leader_name");
  }

  applyRoleUI();
}

openMemberLoginBtn.addEventListener("click", () => {
  leaderAuthBox.classList.add("hidden");
  memberAuthBox.classList.toggle("hidden");
  memberAuthError.classList.add("hidden");
  memberPasswordInput.focus();
});

function handleMemberLogin() {
  const typedPass = memberPasswordInput.value.trim();
  if (typedPass === MEMBER_PASSCODE) {
    memberPasswordInput.value = "";
    memberAuthError.classList.add("hidden");
    memberAuthBox.classList.add("hidden");
    setRole("member");
  } else {
    memberAuthError.classList.remove("hidden");
    triggerShake(memberAuthBox);
  }
}

confirmMemberBtn.addEventListener("click", handleMemberLogin);
memberPasswordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleMemberLogin();
});

openLeaderLoginBtn.addEventListener("click", () => {
  memberAuthBox.classList.add("hidden");
  leaderAuthBox.classList.toggle("hidden");
  leaderAuthError.classList.add("hidden");
  leaderNameInput.focus();
});

function handleLeaderLogin() {
  const typedName = leaderNameInput.value.trim();
  const typedPass = leaderPasswordInput.value.trim();

  if (typedName && typedPass === LEADER_PASSCODE) {
    leaderPasswordInput.value = "";
    leaderAuthError.classList.add("hidden");
    leaderAuthBox.classList.add("hidden");
    setRole("leader", typedName);
  } else {
    leaderAuthError.textContent = !typedName
      ? "اكتب اسم القائد أولاً قبل الدخول."
      : "باسورد القائد غير صحيح، جرب تاني.";
    leaderAuthError.classList.remove("hidden");
    triggerShake(leaderAuthBox);
  }
}

confirmLeaderBtn.addEventListener("click", handleLeaderLogin);
leaderPasswordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleLeaderLogin();
});
leaderNameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleLeaderLogin();
});

switchRoleBtn.addEventListener("click", () => {
  setRole(null);
});

logoutLeaderBtn.addEventListener("click", () => {
  setRole(null);
});

function packMeta(category, duration, attendance, leaderName) {
  const parts = [category || "عام"];
  if (leaderName) parts.push(`القائد: ${leaderName}`);
  if (duration) parts.push(`المدة: ${duration}`);
  if (attendance) parts.push(`الحضور: ${attendance}`);
  return parts.join(" || ");
}

function unpackMeta(raw) {
  if (!raw) return { category: "عام", leader: "", duration: "", attendance: "" };
  const chunks = raw.split(" || ");
  return {
    category: chunks[0] || "عام",
    leader: chunks.find((c) => c.startsWith("القائد: "))?.replace("القائد: ", "") || "",
    duration: chunks.find((c) => c.startsWith("المدة: "))?.replace("المدة: ", "") || "",
    attendance: chunks.find((c) => c.startsWith("الحضور: "))?.replace("الحضور: ", "") || ""
  };
}

async function loadGuide() {
  if (!supabase) {
    entriesList.innerHTML = `<div class="empty">تأكد من وضع رابط ومفتاح Supabase في ملف app.js.</div>`;
    return;
  }

  const { data, error } = await supabase
    .from("scout_lessons")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    console.error(error.message);
    entriesList.innerHTML = `<div class="empty">تعذر تحميل الدليل حالياً.</div>`;
    return;
  }

  const rows = data || [];
  entriesCount.textContent = `${rows.length} سجلات`;
  entriesList.innerHTML = "";

  if (rows.length === 0) {
    entriesList.innerHTML = `<div class="empty">لا توجد سجلات في الدليل بعد.</div>`;
    return;
  }

  rows.forEach((item, index) => {
    const meta = unpackMeta(item.category);
    const card = document.createElement("article");
    card.className = "entry-card";
    card.style.animationDelay = `${Math.min(index * 45, 240)}ms`;
    card.innerHTML = `
      <div class="entry-meta">
        <span class="meta-tag">${meta.category}</span>
        ${meta.leader ? `<span class="meta-leader">القائد: ${meta.leader}</span>` : ""}
        ${meta.duration ? `<span class="meta-time">المدة: ${meta.duration}</span>` : ""}
        ${meta.attendance ? `<span class="meta-attendance">الحضور: ${meta.attendance}</span>` : ""}
      </div>
      <div class="entry-title">${item.title}</div>
      ${item.notes ? `<div class="entry-notes">${item.notes}</div>` : ""}
    `;
    entriesList.appendChild(card);
  });
}

addEntryBtn.addEventListener("click", async () => {
  if (currentRole !== "leader") {
    alert("وضع القائد فقط هو المسموح له بالنشر.");
    return;
  }

  if (!supabase) {
    alert("رابط أو مفتاح Supabase غير مضبوط في app.js.");
    return;
  }

  const title = document.getElementById("lessonTitle").value.trim();
  const category = document.getElementById("lessonCategory").value;
  const duration = document.getElementById("sessionDuration").value.trim();
  const attendance = document.getElementById("attendanceSummary").value.trim();
  const notes = document.getElementById("lessonNotes").value.trim();

  if (!title) {
    alert("اكتب موضوع اليوم أو الدرس أولاً.");
    return;
  }

  const packedCategory = packMeta(category, duration, attendance, currentLeaderName);

  const { error } = await supabase
    .from("scout_lessons")
    .insert([{ title, category: packedCategory, notes }]);

  if (error) {
    alert("حصل خطأ أثناء النشر: " + error.message);
    return;
  }

  document.getElementById("lessonTitle").value = "";
  document.getElementById("sessionDuration").value = "";
  document.getElementById("attendanceSummary").value = "";
  document.getElementById("lessonNotes").value = "";
  document.getElementById("lessonCategory").value = "ثقافي";

  await loadGuide();
});

applyRoleUI();