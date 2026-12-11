// ToDoの追加・完了・削除
// 保存先は、このブラウザ内のlocalStorageです。
// ==============================
// 星空の月間ToDoプランナー
// ==============================

const STORAGE_KEY = "starry-planner-v1";
const OLD_STORAGE_KEY = "class-todo-items-v1";
const MIGRATION_KEY = "starry-planner-migrated-v1";

const form = document.getElementById("todo-form");
const input = document.getElementById("todo-input");
const list = document.getElementById("todo-list");
const emptyMessage = document.getElementById("empty-message");

const monthTitle = document.getElementById("month-title");
const calendarGrid = document.getElementById("calendar-grid");
const selectedDateTitle = document.getElementById("selected-date-title");
const dailyCount = document.getElementById("daily-count");

const goalsSection = document.getElementById("goals-section");
const goalsContainer = document.getElementById("monthly-goals");

const prevMonthButton = document.getElementById("prev-month");
const nextMonthButton = document.getElementById("next-month");

const achieveButton = document.getElementById("achieve-button");
const achieveButtonText = document.getElementById("achieve-button-text");

const today = new Date();

let currentYear = today.getFullYear();
let currentMonth = today.getMonth();
let selectedDate = makeDateKey(today);

let data = loadData();

// ==============================
// 日付の処理
// ==============================

function makeDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getMonthKey(year, month) {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function getMonthData(year, month) {
  const key = getMonthKey(year, month);

  if (!data.months[key]) {
    data.months[key] = {
      goals: ["", "", ""]
    };
  }

  return data.months[key];
}

function getDayData(dateKey) {
  if (!data.days[dateKey]) {
    data.days[dateKey] = {
      todos: [],
      achieved: false
    };
  }

  return data.days[dateKey];
}

function formatJapaneseDate(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];

  return `${year}年${month}月${day}日（${weekdays[date.getDay()]}）`;
}

// ==============================
// データの読み込みと保存
// ==============================

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");

    if (
      saved &&
      typeof saved === "object" &&
      saved.months &&
      saved.days
    ) {
      return saved;
    }
  } catch (error) {
    console.warn("保存データを読み込めませんでした。", error);
  }

  return {
    months: {},
    days: {}
  };
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    alert("データを保存できませんでした。ブラウザの保存容量を確認してね。");
    console.error(error);
  }
}

// 以前のToDoリストの予定を今日の予定に引き継ぐ
function migrateOldTodos() {
  if (localStorage.getItem(MIGRATION_KEY) === "done") {
    return;
  }

  try {
    const oldTodos = JSON.parse(
      localStorage.getItem(OLD_STORAGE_KEY) || "[]"
    );

    if (Array.isArray(oldTodos) && oldTodos.length > 0) {
      const todayData = getDayData(selectedDate);

      const migratedTodos = oldTodos
        .filter(todo => todo && typeof todo.text === "string")
        .map(todo => ({
          id: todo.id || createId(),
          text: todo.text,
          completed: Boolean(todo.completed)
        }));

      todayData.todos = [
        ...migratedTodos,
        ...todayData.todos
      ];

      saveData();
    }

    localStorage.setItem(MIGRATION_KEY, "done");
  } catch (error) {
    console.warn("以前のToDoを引き継げませんでした。", error);
  }
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// ==============================
// 月間目標
// ==============================

function renderGoals() {
  const monthData = getMonthData(currentYear, currentMonth);

  const titleYear = currentYear;
  const titleMonth = currentMonth + 1;

  monthTitle.textContent = `${titleYear}年${titleMonth}月`;

  const goalInputs = goalsContainer.querySelectorAll(".goal-input");

  goalInputs.forEach((goalInput, index) => {
    goalInput.value = monthData.goals[index] || "";
  });
}

goalsContainer.addEventListener("input", (event) => {
  if (!event.target.classList.contains("goal-input")) {
    return;
  }

  const monthData = getMonthData(currentYear, currentMonth);
  const goalInputs = [...goalsContainer.querySelectorAll(".goal-input")];

  monthData.goals = goalInputs.map(goalInput => goalInput.value);

  saveData();
});

// ==============================
// カレンダー
// ==============================

function renderCalendar() {
  calendarGrid.replaceChildren();

  const firstDay = new Date(currentYear, currentMonth, 1);
  const lastDay = new Date(currentYear, currentMonth + 1, 0);

  const startWeekday = firstDay.getDay();
  const daysInMonth = lastDay.getDate();

  // 前月の日付
  const previousMonthLastDay = new Date(
    currentYear,
    currentMonth,
    0
  ).getDate();

  // 6週間分のカレンダーを作る
  for (let index = 0; index < 42; index++) {
    let dayNumber;
    let date;

    if (index < startWeekday) {
      dayNumber = previousMonthLastDay - startWeekday + index + 1;
      date = new Date(currentYear, currentMonth - 1, dayNumber);
    } else if (index >= startWeekday + daysInMonth) {
      dayNumber = index - startWeekday - daysInMonth + 1;
      date = new Date(currentYear, currentMonth + 1, dayNumber);
    } else {
      dayNumber = index - startWeekday + 1;
      date = new Date(currentYear, currentMonth, dayNumber);
    }

    const dateKey = makeDateKey(date);
    const dayData = getDayData(dateKey);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.dataset.date = dateKey;

    if (date.getMonth() !== currentMonth) {
      button.classList.add("other-month");
    }

    if (dateKey === selectedDate) {
      button.classList.add("selected");
    }

    if (dateKey === makeDateKey(today)) {
      button.classList.add("today");
    }

    if (date.getDay() === 0) {
      button.classList.add("sunday");
    }

    if (date.getDay() === 6) {
      button.classList.add("saturday");
    }

    const number = document.createElement("span");
    number.className = "day-number";
    number.textContent = dayNumber;

    const indicators = document.createElement("span");
    indicators.className = "day-indicators";

    if (dayData.todos.length > 0) {
      const dot = document.createElement("i");
      dot.className = "day-plan-dot";
      dot.setAttribute("aria-label", "予定あり");
      indicators.append(dot);
    }

    if (dayData.achieved) {
      const achieved = document.createElement("span");
      achieved.className = "day-achieved";
      achieved.textContent = "✦";
      achieved.setAttribute("aria-label", "達成済み");
      indicators.append(achieved);
    }

    button.append(number, indicators);

    button.setAttribute(
      "aria-label",
      `${formatJapaneseDate(dateKey)}${dayData.achieved ? "、達成済み" : ""}`
    );

    calendarGrid.append(button);
  }
}

calendarGrid.addEventListener("click", (event) => {
  const button = event.target.closest(".calendar-day");

  if (!button) return;

  selectedDate = button.dataset.date;

  const [year, month] = selectedDate.split("-").map(Number);

  currentYear = year;
  currentMonth = month - 1;

  renderAll();
});

// ==============================
// 月の切り替え
// ==============================

prevMonthButton.addEventListener("click", () => {
  changeMonth(-1);
});

nextMonthButton.addEventListener("click", () => {
  changeMonth(1);
});

function changeMonth(amount) {
  const newDate = new Date(currentYear, currentMonth + amount, 1);

  currentYear = newDate.getFullYear();
  currentMonth = newDate.getMonth();

  selectedDate = makeDateKey(newDate);

  renderAll();
}

// ==============================
// その日の予定
// ==============================

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) return;

  const dayData = getDayData(selectedDate);

  dayData.todos.push({
    id: createId(),
    text: text,
    completed: false
  });

  input.value = "";

  saveData();
  renderDaily();
  renderCalendar();

  input.focus();
});

function renderDaily() {
  const dayData = getDayData(selectedDate);

  selectedDateTitle.textContent = formatJapaneseDate(selectedDate);
  dailyCount.textContent = `${dayData.todos.length}件`;

  list.replaceChildren();

  dayData.todos.forEach(todo => {
    const item = document.createElement("li");

    item.className = "todo-item";
    if (todo.completed) {
      item.classList.add("completed");
    }

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = Boolean(todo.completed);
    checkbox.setAttribute("aria-label", `${todo.text}を完了にする`);

    checkbox.addEventListener("change", () => {
      todo.completed = checkbox.checked;
      saveData();
      renderDaily();
    });

    const text = document.createElement("span");
    text.className = "todo-text";
    text.textContent = todo.text;

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "削除";
    deleteButton.setAttribute("aria-label", `${todo.text}を削除`);

    deleteButton.addEventListener("click", () => {
      dayData.todos = dayData.todos.filter(
        item => item.id !== todo.id
      );

      saveData();
      renderDaily();
      renderCalendar();
    });

    item.append(checkbox, text, deleteButton);
    list.append(item);
  });

  emptyMessage.hidden = dayData.todos.length > 0;

  if (dayData.achieved) {
    achieveButton.classList.add("is-achieved");
    achieveButtonText.textContent = "達成済み！ もう一度押すと解除";
  } else {
    achieveButton.classList.remove("is-achieved");
    achieveButtonText.textContent = "この日を達成！";
  }
}

// ==============================
// 達成とロケット
// ==============================

achieveButton.addEventListener("click", () => {
  const dayData = getDayData(selectedDate);

  if (dayData.achieved) {
    dayData.achieved = false;
    saveData();
    renderDaily();
    renderCalendar();
    return;
  }

  dayData.achieved = true;

  saveData();
  renderDaily();
  renderCalendar();

  flyRocket();
});

function flyRocket() {
  const source = document.querySelector(
    `.calendar-day[data-date="${selectedDate}"]`
  );

  const destination = goalsSection;

  if (!source || !destination) return;

  const start = source.getBoundingClientRect();
  const end = destination.getBoundingClientRect();

  const startX = start.left + start.width / 2 - 20;
  const startY = start.top + start.height / 2 - 20;

  const endX = end.left + end.width / 2 - 20;
  const endY = end.top + end.height / 2 - 20;

  const rocket = document.createElement("div");
  rocket.className = "flying-rocket";

  rocket.innerHTML = `
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M27 8C33 5 40 5 43 5C43 8 43 15 40 21L29 32L16 19L27 8Z"/>
      <path d="M16 19L10 20L5 27L17 29"/>
      <path d="M29 32L27 39L20 44L19 32"/>
      <circle cx="32" cy="16" r="4"/>
      <path d="M13 32C10 34 9 38 10 40C13 41 17 40 19 37"/>
    </svg>
  `;

  rocket.style.left = `${startX}px`;
  rocket.style.top = `${startY}px`;
  rocket.style.setProperty("--flight-x", `${endX - startX}px`);
  rocket.style.setProperty("--flight-y", `${endY - startY}px`);

  document.body.append(rocket);

  rocket.addEventListener("animationend", () => {
    rocket.remove();
  }, { once: true });
}

// ==============================
// 全体の表示
// ==============================

function renderAll() {
  renderGoals();
  renderCalendar();
  renderDaily();
}

// ==============================
// 起動
// ==============================

migrateOldTodos();
renderAll();