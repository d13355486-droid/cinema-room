const picker = document.getElementById("filePicker");
const video = document.getElementById("video");
const empty = document.getElementById("empty");
const fileState = document.getElementById("fileState");
const playBtn = document.getElementById("playBtn");
let currentUrl = null;

picker.addEventListener("change", () => {
  const file = picker.files && picker.files[0];
  if (!file) return;
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(file);
  video.src = currentUrl;
  video.style.display = "block";
  empty.style.display = "none";
  fileState.textContent = file.name;
  video.load();
});

playBtn.addEventListener("click", async () => {
  if (!video.src) {
    picker.click();
    return;
  }
  if (video.paused) {
    try { await video.play(); } catch (e) { fileState.textContent = "Нажми Play на самом видео"; }
  } else {
    video.pause();
  }
});
window.addEventListener("beforeunload", () => {
  if (currentUrl) URL.revokeObjectURL(currentUrl);
});
