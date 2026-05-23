const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

let tasks = [];

function sendAction(payload) {
  if (tg) {
    tg.sendData(JSON.stringify(payload));
  }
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

if (tg) {
  tg.onEvent("message", (msg) => {
    try {
      tasks = JSON.parse(msg.text);
      renderTasks();
    } catch (e) {}
  });
}

document.addEventListener("DOMContentLoaded", () => {
  sendAction({ action: "get" });

  const addBtn = document.getElementById("add-btn");
  const newTaskInput = document.getElementById("new-task");

  function addTask() {
    const text = newTaskInput.value.trim();
    if (text) {
      sendAction({ action: "add", text });
      newTaskInput.value = "";
    }
  }

  addBtn.addEventListener("click", addTask);
  newTaskInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addTask();
  });

  document.getElementById("task-list").addEventListener("click", (e) => {
    const li = e.target.closest(".task-item");
    if (!li) return;
    const id = Number(li.dataset.id);

    if (e.target.classList.contains("delete-btn")) {
      sendAction({ action: "delete", id });
      return;
    }

    if (e.target.classList.contains("edit-btn")) {
      const span = li.querySelector(".task-text");
      const currentText = span.textContent;

      const input = document.createElement("input");
      input.type = "text";
      input.className = "edit-input";
      input.value = currentText;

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
      if (text) {
        sendAction({ action: "edit", id, text });
      }
      return;
    }
  });

  document.getElementById("task-list").addEventListener("change", (e) => {
    if (e.target.classList.contains("task-check")) {
      const li = e.target.closest(".task-item");
      const id = Number(li.dataset.id);
      sendAction({ action: "toggle", id });
    }
  });
});
