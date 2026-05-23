const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const API_URL = new URLSearchParams(window.location.search).get("api") || "";
let tasks = [];

async function api(method, path, body) {
  const res = await fetch(API_URL + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Init-Data": tg?.initData || "",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

function renderTasks() {
  const list = document.getElementById("task-list");
  const emptyState = document.getElementById("empty-state");
  const stats = document.getElementById("stats");

  list.innerHTML = "";

  if (tasks.length === 0) {
    emptyState.style.display = "block";
  } else {
    emptyState.style.display = "none";
    tasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = "task-item" + (task.done ? " done" : "");
      li.dataset.id = task.id;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "task-check";
      checkbox.checked = task.done;

      const span = document.createElement("span");
      span.className = "task-text";
      span.textContent = task.text;

      const actions = document.createElement("div");
      actions.className = "task-actions";

      const editBtn = document.createElement("button");
      editBtn.className = "edit-btn";
      editBtn.title = "Редактировать";
      editBtn.textContent = "✏️";

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "delete-btn";
      deleteBtn.title = "Удалить";
      deleteBtn.textContent = "🗑";

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);

      li.appendChild(checkbox);
      li.appendChild(span);
      li.appendChild(actions);
      list.appendChild(li);
    });
  }

  const doneCount = tasks.filter((t) => t.done).length;
  stats.textContent = `${doneCount} / ${tasks.length}`;
}

async function loadTasks() {
  try {
    tasks = await api("GET", "/api/tasks");
    renderTasks();
  } catch (e) {
    console.error("Ошибка загрузки задач:", e);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadTasks();

  const addBtn = document.getElementById("add-btn");
  const newTaskInput = document.getElementById("new-task");

  async function addTask() {
    const text = newTaskInput.value.trim();
    if (!text) return;
    newTaskInput.value = "";
    try {
      tasks = await api("POST", "/api/tasks", { text });
      renderTasks();
    } catch (e) {
      console.error("Ошибка добавления:", e);
    }
  }

  addBtn.addEventListener("click", addTask);
  newTaskInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addTask();
  });

  document.getElementById("task-list").addEventListener("click", async (e) => {
    const li = e.target.closest(".task-item");
    if (!li) return;
    const id = Number(li.dataset.id);

    if (e.target.classList.contains("delete-btn")) {
      try {
        tasks = await api("DELETE", `/api/tasks/${id}`);
        renderTasks();
      } catch (e) {
        console.error("Ошибка удаления:", e);
      }
      return;
    }

    if (e.target.classList.contains("edit-btn")) {
      const span = li.querySelector(".task-text");
      const input = document.createElement("input");
      input.type = "text";
      input.className = "edit-input";
      input.value = span.textContent;

      const saveBtn = document.createElement("button");
      saveBtn.className = "save-btn";
      saveBtn.title = "Сохранить";
      saveBtn.textContent = "✅";

      li.replaceChild(input, span);
      e.target.replaceWith(saveBtn);
      input.focus();
      return;
    }

    if (e.target.classList.contains("save-btn")) {
      const input = li.querySelector(".edit-input");
      const text = input.value.trim();
      if (!text) return;
      try {
        tasks = await api("PATCH", `/api/tasks/${id}/edit`, { text });
        renderTasks();
      } catch (e) {
        console.error("Ошибка редактирования:", e);
      }
      return;
    }
  });

  document.getElementById("task-list").addEventListener("change", async (e) => {
    if (e.target.classList.contains("task-check")) {
      const li = e.target.closest(".task-item");
      const id = Number(li.dataset.id);
      try {
        tasks = await api("PATCH", `/api/tasks/${id}/toggle`);
        renderTasks();
      } catch (e) {
        console.error("Ошибка toggle:", e);
      }
    }
  });
});
