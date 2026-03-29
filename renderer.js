const { ipcRenderer } = require("electron");
const path = require("path");

let selectedFiles = [];

const consoleBox = document.getElementById("console");
const progress = document.getElementById("progress");
const dropZone = document.getElementById("dropZone");

// Drag & drop
dropZone.addEventListener("dragover", e => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));

dropZone.addEventListener("drop", e => {
  e.preventDefault();
  dropZone.classList.remove("dragover");

  selectedFiles = Array.from(e.dataTransfer.files)
    .filter(f => f.name.endsWith(".mcpack"))
    .map(f => f.path);

  if (selectedFiles.length) {
    consoleBox.innerHTML += `Selected ${selectedFiles.length} file(s): ${selectedFiles.map(f => path.basename(f)).join(", ")}<br>`;
  } else {
    consoleBox.innerHTML += "No valid .mcpack files detected!<br>";
  }
});

// Select button
document.getElementById("selectBtn").addEventListener("click", async () => {
  const files = await ipcRenderer.invoke("select-pack");
  if (files && files.length) {
    selectedFiles = files;
    consoleBox.innerHTML += `Selected ${files.length} file(s): ${files.map(f => path.basename(f)).join(", ")}<br>`;
  }
});

// Fix button
document.getElementById("fixBtn").addEventListener("click", async () => {
  if (!selectedFiles.length) {
    consoleBox.innerHTML += "No files selected!<br>";
    return;
  }

  consoleBox.innerHTML += "Starting pack fix...<br>";
  const result = await ipcRenderer.invoke("fix-pack", selectedFiles);

  if (result.status === "done") {
    consoleBox.innerHTML += "All packs processed!<br>";
  } else {
    consoleBox.innerHTML += `Error: ${result.error}<br>`;
  }
});

// Listen for console and progress updates
ipcRenderer.on("console", (e, text) => {
  consoleBox.innerHTML += text + "<br>";
  consoleBox.scrollTop = consoleBox.scrollHeight;
});

ipcRenderer.on("progress", (e, value) => {
  progress.style.width = value + "%";
});