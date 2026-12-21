const sampleStoryboard = {
  title: "كل بداية عظيمة تبدأ بخطوة صغيرة",
  description: "رحلة قصيرة لتكتشف كيف تحول خطوة بسيطة إلى عادة تصنع فرقاً كبيراً في حياتك.",
  hashtags: ["#تطوير_الذات", "#بداية_جديدة", "#تحفيز"],
  scenes: [
    { narration: "هل فكرت يوماً أن إنجازاً كبيراً قد يبدأ بدقيقتين فقط؟", visual: "افتتاحية مشوقة مع توهج تدريجي", onScreenText: "كل بداية... بخطوة صغيرة" },
    { narration: "بدلاً من انتظار الوقت المثالي، ابدأ اليوم بأبسط خطوة ممكنة.", visual: "انتقال من الظلام إلى ضوء دافئ", onScreenText: "ابدأ اليوم، ولو بالقليل" },
    { narration: "كررها غداً، ثم في اليوم التالي. الاستمرار أهم من الكمال.", visual: "حركة تصاعدية مع نقاط مضيئة", onScreenText: "الاستمرار يصنع الفرق ✦" },
  ],
};

let storyboard = structuredClone(sampleStoryboard);
let aspectRatio = "portrait";
const form = document.querySelector("#generator-form");
const topic = document.querySelector("#topic");
const sceneList = document.querySelector("#scene-list");
const preview = document.querySelector("#video-preview");
const errorBox = document.querySelector("#form-error");
const generateButton = document.querySelector("#generate-button");
const downloadLink = document.querySelector("#download-link");
let currentVideoUrl;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

function render() {
  const scenes = storyboard.scenes;
  sceneList.innerHTML = scenes.map((scene, index) => `
    <article class="scene-card" data-index="${index}">
      <span class="scene-index">${String(index + 1).padStart(2, "0")}</span>
      <div class="scene-fields">
        <label>نص المشهد ${index + 1}<textarea data-field="narration" aria-label="نص المشهد ${index + 1}">${escapeHtml(scene.narration)}</textarea></label>
        <label>النص الظاهر في الفيديو<textarea class="screen-text" data-field="onScreenText" aria-label="النص الظاهر في المشهد ${index + 1}">${escapeHtml(scene.onScreenText)}</textarea></label>
      </div>
      <button class="scene-delete" type="button" aria-label="حذف المشهد ${index + 1}" title="حذف المشهد">×</button>
    </article>
  `).join("");

  const count = scenes.length;
  document.querySelector("#scene-count").textContent = `${count} ${count === 1 ? "مشهد" : "مشاهد"}`;
  document.querySelector("#scene-pill").textContent = `${count} ${count === 1 ? "مشهد" : "مشاهد"}`;
  updatePreview();
}

function updatePreview() {
  const index = Number(preview.dataset.index || 0) % storyboard.scenes.length;
  const scene = storyboard.scenes[index];
  const title = scene?.onScreenText || "اكتب فكرة مشهدك";
  document.querySelector("#preview-title").textContent = title;
  document.querySelector("#preview-caption").textContent = scene?.narration || "";
  document.querySelector("#preview-counter").textContent =
    `${String(index + 1).padStart(2, "0")} / ${String(storyboard.scenes.length).padStart(2, "0")}`;
  document.querySelector("#preview-progress").style.width =
    `${((index + 1) / storyboard.scenes.length) * 100}%`;
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function clearError() {
  errorBox.hidden = true;
  errorBox.textContent = "";
}

function loadSample() {
  storyboard = structuredClone(sampleStoryboard);
  preview.dataset.index = "0";
  render();
  clearError();
}

function drawVideoFrame(context, scene, sceneIndex, sceneProgress, width, height, landscape) {
  const palette = [
    ["#211c30", "#303854", "#d59ad2"],
    ["#1b2830", "#36435a", "#8fdbc8"],
    ["#30232a", "#4b3850", "#f0bb8f"],
    ["#202533", "#484268", "#b8a5ff"],
  ][sceneIndex % 4];
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, palette[0]);
  gradient.addColorStop(1, palette[1]);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  const centerX = width * 0.5;
  const centerY = height * (landscape ? 0.42 : 0.37);
  const radius = Math.min(width, height) * (0.21 + Math.sin(sceneProgress * Math.PI) * 0.025);
  context.save();
  context.globalAlpha = 0.38;
  context.strokeStyle = palette[2];
  context.lineWidth = Math.max(1, width * 0.0025);
  for (const scale of [1, 1.28, 0.76]) {
    context.beginPath();
    context.ellipse(centerX, centerY, radius * scale, radius * scale * 0.72, sceneProgress * 0.55, 0, Math.PI * 2);
    context.stroke();
  }
  context.restore();

  context.fillStyle = palette[2];
  context.globalAlpha = 0.75;
  context.font = `${Math.round(Math.min(width, height) * 0.18)}px sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("✳", centerX, centerY);
  context.globalAlpha = 1;

  const margin = width * 0.09;
  context.textAlign = "right";
  context.direction = /[\u0600-\u06ff]/.test(scene.onScreenText) ? "rtl" : "ltr";
  context.fillStyle = "#efc5f3";
  context.font = `600 ${Math.round(Math.min(width, height) * 0.033)}px sans-serif`;
  context.fillText("AI YOUTUBE STUDIO", width - margin, height * 0.075);

  context.fillStyle = "#ffffff";
  context.font = `700 ${Math.round(Math.min(width, height) * 0.061)}px sans-serif`;
  const maxWidth = width - margin * 2;
  const words = scene.onScreenText.trim().split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  const lineHeight = Math.min(width, height) * 0.083;
  const titleY = height * (landscape ? 0.69 : 0.70);
  lines.slice(0, 4).forEach((text, index) => {
    context.fillText(text, width - margin, titleY + (index - (Math.min(lines.length, 4) - 1) / 2) * lineHeight);
  });

  context.fillStyle = "#ffffffb8";
  context.font = `${Math.round(Math.min(width, height) * 0.026)}px sans-serif`;
  context.fillText(`${String(sceneIndex + 1).padStart(2, "0")} / ${String(storyboard.scenes.length).padStart(2, "0")}`, width - margin, height * 0.91);
  context.fillStyle = "#ffffff33";
  context.fillRect(margin, height * 0.955, width - margin * 2, Math.max(3, height * 0.005));
  context.fillStyle = palette[2];
  context.fillRect(margin, height * 0.955, (width - margin * 2) * ((sceneIndex + sceneProgress) / storyboard.scenes.length), Math.max(3, height * 0.005));
}

async function exportVideo() {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    throw new Error("تصدير الفيديو غير مدعوم في هذا المتصفح. جرّب أحدث إصدار من Chrome أو Firefox.");
  }
  const landscape = aspectRatio === "landscape";
  const canvas = document.createElement("canvas");
  canvas.width = landscape ? 1280 : 720;
  canvas.height = landscape ? 720 : 1280;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("تعذر تجهيز لوحة رسم الفيديو.");

  const stream = canvas.captureStream(30);
  const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
    .find((type) => MediaRecorder.isTypeSupported(type));
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  const finished = new Promise((resolve, reject) => {
    recorder.onstop = resolve;
    recorder.onerror = () => reject(new Error("حدث خطأ أثناء تسجيل الفيديو."));
  });

  recorder.start();
  const targetDuration = Number(document.querySelector("#duration").value);
  const secondsPerScene = targetDuration / storyboard.scenes.length;
  for (let index = 0; index < storyboard.scenes.length; index += 1) {
    const startedAt = performance.now();
    await new Promise((resolve) => {
      function frame(now) {
        const progress = Math.min(1, (now - startedAt) / (secondsPerScene * 1_000));
        drawVideoFrame(context, storyboard.scenes[index], index, progress, canvas.width, canvas.height, landscape);
        if (progress < 1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }
  recorder.stop();
  await finished;
  stream.getTracks().forEach((track) => track.stop());
  if (!chunks.length) throw new Error("لم يتم إنشاء بيانات الفيديو.");
  return new Blob(chunks, { type: recorder.mimeType || "video/webm" });
}

topic.addEventListener("input", () => {
  document.querySelector("#topic-count").textContent = `${topic.value.length} / 500`;
});

sceneList.addEventListener("input", (event) => {
  const field = event.target.dataset.field;
  const card = event.target.closest(".scene-card");
  if (!field || !card) return;
  storyboard.scenes[Number(card.dataset.index)][field] = event.target.value;
  updatePreview();
});

sceneList.addEventListener("click", (event) => {
  if (!event.target.closest(".scene-delete")) return;
  if (storyboard.scenes.length <= 1) {
    showError("يجب أن تحتوي لوحة الفيديو على مشهد واحد على الأقل.");
    return;
  }
  const index = Number(event.target.closest(".scene-card").dataset.index);
  storyboard.scenes.splice(index, 1);
  preview.dataset.index = String(Math.min(Number(preview.dataset.index || 0), storyboard.scenes.length - 1));
  render();
});

document.querySelector("#add-scene").addEventListener("click", () => {
  if (storyboard.scenes.length >= 12) {
    showError("يمكنك إضافة 12 مشهداً كحد أقصى.");
    return;
  }
  storyboard.scenes.push({ narration: "أضف نص التعليق لهذا المشهد.", visual: "حركة وألوان متناسقة", onScreenText: "اكتب عنوان المشهد" });
  render();
  clearError();
});

document.querySelector("#sample-button").addEventListener("click", loadSample);

document.querySelector("#format-button").addEventListener("click", (event) => {
  aspectRatio = aspectRatio === "portrait" ? "landscape" : "portrait";
  preview.classList.toggle("landscape", aspectRatio === "landscape");
  event.currentTarget.innerHTML = `${aspectRatio === "portrait" ? "9:16" : "16:9"} <span>⌄</span>`;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError();
  const values = new FormData(form);
  generateButton.disabled = true;
  document.querySelector("#generate-label").textContent = "يتم إعداد المخطط...";
  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: values.get("topic"),
        language: values.get("language"),
        style: values.get("style"),
        audience: values.get("audience"),
        duration: Number(values.get("duration")),
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "تعذر إنشاء المخطط.");
    storyboard = result;
    preview.dataset.index = "0";
    render();
  } catch (error) {
    showError(error.message);
  } finally {
    generateButton.disabled = false;
    document.querySelector("#generate-label").textContent = "أنشئ مخطط الفيديو";
  }
});

document.querySelector("#export-button").addEventListener("click", async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  button.firstElementChild.textContent = "…";
  clearError();
  downloadLink.hidden = true;
  try {
    const blob = await exportVideo();
    if (currentVideoUrl) URL.revokeObjectURL(currentVideoUrl);
    currentVideoUrl = URL.createObjectURL(blob);
    downloadLink.href = currentVideoUrl;
    downloadLink.download = "ai-youtube-video.webm";
    downloadLink.hidden = false;
    downloadLink.textContent = `تنزيل الفيديو (${(blob.size / 1_000_000).toFixed(1)} MB)`;
  } catch (error) {
    showError(error.message);
  } finally {
    button.disabled = false;
    button.firstElementChild.textContent = "↓";
  }
});

setInterval(() => {
  preview.dataset.index = String((Number(preview.dataset.index || 0) + 1) % storyboard.scenes.length);
  updatePreview();
}, 4_000);

fetch("/api/health")
  .then((response) => response.json())
  .then(({ configured }) => {
    if (configured) document.querySelector("#connection-label").textContent = "الذكاء الاصطناعي متصل";
  })
  .catch(() => {
    document.querySelector("#connection-label").textContent = "وضع العرض";
  });

render();
