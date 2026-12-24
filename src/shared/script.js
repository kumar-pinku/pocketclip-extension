const icons = {"save": "<path d=\"M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12l4 4v12a2 2 0 0 1-2 2Z\"/><path d=\"M7 3v6h10V3M7 21v-8h10v8\"/>", "tab": "<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" rx=\"3\"/><path d=\"M3 9h18M7 6.5h.01M10 6.5h.01\"/>", "trash": "<path d=\"M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7\"/>", "search": "<circle cx=\"10.5\" cy=\"10.5\" r=\"7.5\"/><path d=\"m16 16 5 5\"/>", "layers": "<path d=\"m12 3 10 6-10 6L2 9l10-6ZM2 15l10 6 10-6\"/>", "copy": "<rect x=\"8\" y=\"3\" width=\"12\" height=\"15\" rx=\"2\"/><path d=\"M15 3v3h-3V3M5 7H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1\"/>", "link": "<path d=\"M10 13a5 5 0 0 0 7 .2l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7-.2l-3 3a5 5 0 0 0 7 7l1.7-1.7\"/>", "more": "<circle cx=\"12\" cy=\"5\" r=\"1\"/><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"12\" cy=\"19\" r=\"1\"/>"};
function icon(name) { return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`; }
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
    let oldData;
    try { oldData = JSON.parse(old); } catch { return resolve(); }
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
    if (!tabs[0]?.url) return;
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
  Itemlist.replaceChildren();
  const matches = Items.map((text, index) => ({ text, index }));
  if (!matches.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    const heading = document.createElement("strong");
    heading.textContent = "Your pocket is ready";
    empty.append(heading, document.createTextNode("Save a thought, a link, or the tab you're on."));
    Itemlist.append(empty);
    return;
  }
  for (const { text, index } of matches) {
    const li = document.createElement("li");
    li.className = "list-items";
    li.dataset.index = index;
    const isLink = /^(?:https?|chrome|chrome-extension|file):\/\//i.test(text);
    li.innerHTML = `<span class="type-icon">${isLink ? icon("link") : "T"}</span><div class="item-content"><span class="item-text"></span><p class="item-meta">${isLink ? "Link" : "Text"}</p></div><div class="item-actions"><button class="copyItem" title="Copy" aria-label="Copy item">${icon("copy")}</button><button class="deleteItem" title="Delete" aria-label="Delete item">${icon("trash")}</button><button class="moreItem" title="More options" aria-label="More options" aria-expanded="false">${icon("more")}</button></div>`;
    if (isLink) {
      const link = document.createElement("a");
      link.className = "type-icon item-link";
      link.href = text;
      link.title = "Open link";
      link.setAttribute("aria-label", "Open saved link");
      link.innerHTML = icon("link");
      link.addEventListener("click", event => {
        event.preventDefault();
        chrome.tabs.create({ url: text });
      });
      li.querySelector(".type-icon").replaceWith(link);
    }
    const span = li.querySelector(".item-text");
    span.textContent = text;
    span.title = text;
    const copy = li.querySelector(".copyItem");
    copy.addEventListener("click", async () => {
      try {
        await copyToClipBoard(text);
        copy.textContent = "✓";
        copy.classList.add("copied");
        document.getElementById("status").textContent = "Copied to clipboard";
        setTimeout(() => { copy.innerHTML = icon("copy"); copy.classList.remove("copied"); }, 1500);
      } catch { document.getElementById("status").textContent = "Could not copy. Please try again."; }
    });
    li.querySelector(".deleteItem").addEventListener("click", () => deleteItem(index));
    function edit() {
      const input = document.createElement("input");
      input.value = text;
      input.className = "edit-input";
      input.setAttribute("aria-label", "Edit saved item");
      li.classList.add("editing");
      span.replaceWith(input);
      input.focus(); input.select();
      let committed = false;
      function commit() {
        if (committed) return;
        committed = true;
        const value = input.value.trim();
        if (value && value !== text) { myInput[index] = value; save(); }
        render(myInput);
      }
      input.addEventListener("blur", commit);
      input.addEventListener("keydown", event => {
        if (event.key === "Enter") input.blur();
        if (event.key === "Escape") { input.value = text; input.blur(); }
      });
    }
    span.addEventListener("dblclick", edit);
    const more = li.querySelector(".moreItem");
    more.addEventListener("click", () => {
      const existing = li.querySelector(".item-menu");
      Itemlist.querySelectorAll(".item-menu").forEach(menu => menu.remove());
      Itemlist.querySelectorAll(".moreItem").forEach(button => button.setAttribute("aria-expanded", "false"));
      if (existing) return;
      const menu = document.createElement("div");
      menu.className = "item-menu";
      const editButton = document.createElement("button");
      editButton.textContent = "Edit item";
      editButton.addEventListener("click", () => { menu.remove(); more.setAttribute("aria-expanded", "false"); edit(); });
      menu.append(editButton);
      if (isLink) {
        const open = document.createElement("button");
        open.textContent = "Open link";
        open.addEventListener("click", () => { chrome.tabs.create({ url: text }); menu.remove(); more.setAttribute("aria-expanded", "false"); });
        menu.append(open);
      }
      li.append(menu);
      more.setAttribute("aria-expanded", "true");
    });
    Itemlist.append(li);
  }
}

function deleteItem(index) {
  myInput.splice(index, 1);
  save();
  render(myInput);
}

function copyToClipBoard(text) {
  return navigator.clipboard.writeText(text).catch(() => {
    const textField = document.createElement("textarea");
    textField.value = text;
    document.body.appendChild(textField);
    textField.select();
    const copied = document.execCommand("copy");
    textField.remove();
    if (!copied) throw new Error("Copy failed");
  });
}

document.addEventListener("DOMContentLoaded", function () {
  const textareaElement = document.getElementById("myTextarea");
  textareaElement.addEventListener("input", function () {
    textareaElement.style.height = "auto";
    textareaElement.style.height = textareaElement.scrollHeight + "px";
  });
});
