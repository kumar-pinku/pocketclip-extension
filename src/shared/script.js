let myInput = [];
const inputItem = document.getElementById("myTextarea");
const saveInputItem = document.getElementById("save-input");
const deleteAllItemBtn = document.getElementById("delete-all-Item");
const saveTabBtn = document.getElementById("save-btn");
const Itemlist = document.getElementById("Item-list");
const openSidePanelBtn = document.getElementById("open-sidepanel");

function save() {
  chrome.storage.local.set({ myInput });
}

function loadAndRender() {
  chrome.storage.local.get("myInput", (result) => {
    myInput = result.myInput || [];
    render(myInput);
  });
}

migrateFromLocalStorage().then(loadAndRender);

function migrateFromLocalStorage() {
  return new Promise((resolve) => {
    const old = localStorage.getItem("myInput");
    if (!old) return resolve();
    const oldData = JSON.parse(old);
    if (!oldData || !oldData.length) return resolve();
    chrome.storage.local.get("myInput", (result) => {
      const existing = result.myInput || [];
      // Merge old data, avoid duplicates
      const merged = [...oldData.filter(item => !existing.includes(item)), ...existing];
      chrome.storage.local.set({ myInput: merged }, () => {
        localStorage.removeItem("myInput");
        resolve();
      });
    });
  });
}

// Keep in sync when storage changes (e.g. sidepanel updates data)
chrome.storage.onChanged.addListener((changes) => {
  if (changes.myInput) {
    myInput = changes.myInput.newValue || [];
    render(myInput);
  }
});

saveTabBtn.addEventListener("click", function () {
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    myInput.unshift(tabs[0].url);
    save();
    render(myInput);
  });
});

deleteAllItemBtn.addEventListener("dblclick", function () {
  myInput = [];
  save();
  render(myInput);
});

saveInputItem.addEventListener("click", function () {
  if (inputItem.value.trim() !== "") {
    myInput.unshift(inputItem.value.trim());
    save();
    render(myInput);
  }
  inputItem.value = "";
});

if (openSidePanelBtn) {
  openSidePanelBtn.addEventListener("click", () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.runtime.sendMessage({
        action: "openSidePanel",
        windowId: tabs[0].windowId,
      });
      window.close();
    });
  });
}

function render(Items) {
  let listItems = "";
  if (Items.length === 0) {
    Itemlist.innerHTML = `<li class="empty-state">No saved items yet.</li>`;
    return;
  }
  for (let i = 0; i < Items.length; i++) {
    listItems += `<li class="list-items" data-index="${i}">
      <span class="item-text" title="${Items[i]}">${Items[i]}</span>
      <div class="item-actions">
        <button class="copyItem" title="Copy">📋</button>
        <button class="deleteItem" title="Delete">×</button>
      </div>
    </li>`;
  }

  Itemlist.innerHTML = listItems;

  Itemlist.querySelectorAll(".copyItem").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = btn.closest("li").querySelector(".item-text").textContent;
      copyToClipBoard(text);
      btn.textContent = "✓";
      btn.classList.add("copied");
      setTimeout(() => {
        btn.textContent = "📋";
        btn.classList.remove("copied");
      }, 1500);
    });
  });

  Itemlist.querySelectorAll(".deleteItem").forEach((btn) => {
    btn.addEventListener("click", () => {
      const index = parseInt(btn.closest("li").dataset.index, 10);
      deleteItem(index);
    });
  });

  Itemlist.querySelectorAll(".item-text").forEach((span) => {
    span.addEventListener("dblclick", () => {
      const li = span.closest("li");
      const index = parseInt(li.dataset.index, 10);
      const original = myInput[index];

      const input = document.createElement("input");
      input.type = "text";
      input.value = original;
      input.className = "edit-input";
      span.replaceWith(input);
      li.classList.add("editing");
      input.focus();
      input.select();

      function commit() {
        const val = input.value.trim();
        if (val && val !== original) {
          myInput[index] = val;
          save();
        }
        render(myInput);
      }

      input.addEventListener("blur", commit);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") input.blur();
        if (e.key === "Escape") {
          input.value = original;
          input.blur();
        }
      });
    });
  });
}

function deleteItem(index) {
  myInput.splice(index, 1);
  save();
  render(myInput);
}

function copyToClipBoard(text) {
  navigator.clipboard.writeText(text).catch(() => {
    const textField = document.createElement("textarea");
    textField.innerText = text;
    document.body.appendChild(textField);
    textField.select();
    document.execCommand("copy");
    textField.remove();
  });
}

document.addEventListener("DOMContentLoaded", function () {
  const textareaElement = document.getElementById("myTextarea");
  textareaElement.addEventListener("input", function () {
    textareaElement.style.height = "auto";
    textareaElement.style.height = textareaElement.scrollHeight + "px";
  });
});
