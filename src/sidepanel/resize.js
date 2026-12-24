(function () {
  const MIN_W = 160, MAX_W = 800;
  const handle = document.getElementById("resize-handle");
  let startX, startW, dragging = false;

  chrome.storage.local.get("panelWidth", ({ panelWidth }) => {
    if (panelWidth) document.body.style.width = panelWidth + "px";
  });

  handle.addEventListener("mousedown", e => {
    e.preventDefault();
    dragging = true;
    startX = e.clientX;
    startW = document.body.offsetWidth;
    handle.classList.add("dragging");
    document.body.style.userSelect = "none";
  });

  document.addEventListener("mousemove", e => {
    if (!dragging) return;
    const delta = startX - e.clientX;
    const newW = Math.min(MAX_W, Math.max(MIN_W, startW + delta));
    document.body.style.width = newW + "px";
  });

  document.addEventListener("mouseup", () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove("dragging");
    document.body.style.userSelect = "";
    chrome.storage.local.set({ panelWidth: document.body.offsetWidth });
  });
})();
