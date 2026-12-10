import { createStore } from "./store.js";
import { MAX_IMAGES, validateImage } from "./media-utils.js";

const DB_NAME = "in-motion-publish";
const DB_VERSION = 1;
const DRAFT_STORE = "drafts";
const SHARE_CACHE = "in-motion-share-v1";

const state = {
  store: null,
  user: null,
  photos: [],
  editingDraftId: null,
  installPrompt: null,
};

const form = document.querySelector("[data-quick-form]");
const fileInput = document.querySelector("[data-file-input]");
const previewList = document.querySelector("[data-preview-list]");
const fileNote = document.querySelector("[data-file-note]");
const formStatus = document.querySelector("[data-form-status]");
const bodyInput = document.querySelector("[data-body-input]");
const bodyCount = document.querySelector("[data-body-count]");
const authCard = document.querySelector("[data-auth-card]");
const authForm = document.querySelector("[data-auth-form]");
const authStatus = document.querySelector("[data-auth-status]");
const draftList = document.querySelector("[data-draft-list]");
const draftCount = document.querySelector("[data-draft-count]");
const resetButton = document.querySelector("[data-reset]");
const formTitle = document.querySelector("[data-form-title]");
const installButton = document.querySelector("[data-install-app]");

function createId() {
  return crypto.randomUUID?.() ?? `draft-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function setStatus(node, message, isError = false) {
  if (!node) return;
  node.textContent = message;
  node.classList.toggle("is-error", isError);
}

function showToast(message) {
  document.querySelector(".site-toast")?.remove();
  const toast = document.createElement("div");
  toast.className = "site-toast";
  toast.textContent = message;
  document.body.append(toast);
  window.setTimeout(() => toast.remove(), 3500);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  navigator.serviceWorker
    .register("./sw.js", { scope: "./" })
    .catch((error) => console.warn("PWA 离线功能注册失败。", error));
}

function updateNetworkStatus() {
  const node = document.querySelector("[data-network-status]");
  if (!node) return;
  node.textContent = navigator.onLine ? "在线" : "离线 · 可先存草稿";
  node.classList.toggle("is-offline", !navigator.onLine);
}

function updateMode() {
  const mode = document.querySelector("[data-publish-mode]");
  if (!mode || !state.store) return;

  const cloudUser = state.store.isCloud ? state.user : null;
  mode.innerHTML = `
    <span class="status-dot" aria-hidden="true"></span>
    ${
      state.store.isCloud
        ? cloudUser
          ? `云端已登录 · ${cloudUser.email}`
          : "云端模式 · 请先登录"
        : "本地演示 · 内容保存在当前浏览器"
    }
  `;
  authCard.hidden = !state.store.isCloud || Boolean(cloudUser);

  if (state.store.isCloud && !cloudUser) {
    setStatus(authStatus, "发布云端内容前，请先获取邮箱登录链接。");
  }
}

function clearPhotos() {
  state.photos.forEach((item) => URL.revokeObjectURL(item.url));
  state.photos = [];
}

function addFiles(files) {
  const incoming = Array.from(files || []);
  if (!incoming.length) return;

  const remaining = MAX_IMAGES - state.photos.length;
  if (remaining <= 0) {
    setStatus(formStatus, `一次最多发布 ${MAX_IMAGES} 张照片。`, true);
    return;
  }

  const selected = incoming.slice(0, remaining);
  try {
    selected.forEach(validateImage);
  } catch (error) {
    setStatus(formStatus, error.message, true);
    return;
  }

  selected.forEach((file) => {
    state.photos.push({
      id: createId(),
      file,
      url: URL.createObjectURL(file),
    });
  });

  if (incoming.length > remaining) {
    setStatus(formStatus, `已选择前 ${remaining} 张照片，单次最多 ${MAX_IMAGES} 张。`);
  } else {
    setStatus(formStatus, "");
  }
  renderPreviews();
}

function removePhoto(id) {
  const target = state.photos.find((item) => item.id === id);
  if (target) URL.revokeObjectURL(target.url);
  state.photos = state.photos.filter((item) => item.id !== id);
  renderPreviews();
}

function renderPreviews() {
  previewList.innerHTML = state.photos
    .map(
      (item, index) => `
        <article class="quick-preview">
          <img src="${item.url}" alt="待发布照片 ${index + 1}">
          <button
            class="quick-preview__remove"
            type="button"
            data-remove-photo="${item.id}"
            aria-label="移除第 ${index + 1} 张照片"
          >×</button>
        </article>
      `,
    )
    .join("");

  previewList.querySelectorAll("[data-remove-photo]").forEach((button) => {
    button.addEventListener("click", () => removePhoto(button.dataset.removePhoto));
  });
  fileNote.textContent = state.photos.length
    ? `已选择 ${state.photos.length} / ${MAX_IMAGES} 张，发布前自动压缩。`
    : `最多 ${MAX_IMAGES} 张，支持 JPG、PNG、WebP、GIF。`;
}

function resetForm({ keepEditingId = false } = {}) {
  form.reset();
  clearPhotos();
  renderPreviews();
  bodyCount.textContent = "0";
  if (!keepEditingId) state.editingDraftId = null;
  formTitle.textContent = state.editingDraftId ? "继续编辑草稿" : "发布新生活";
  resetButton.hidden = !state.editingDraftId;
  setStatus(formStatus, "");
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("当前浏览器不支持本地草稿。"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(DRAFT_STORE)) {
        database.createObjectStore(DRAFT_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("草稿数据库打开失败。"));
  });
}

async function writeDraft(draft) {
  const database = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(DRAFT_STORE, "readwrite");
    transaction.objectStore(DRAFT_STORE).put(draft);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

async function readDrafts() {
  const database = await openDatabase();
  const drafts = await new Promise((resolve, reject) => {
    const transaction = database.transaction(DRAFT_STORE, "readonly");
    const request = transaction.objectStore(DRAFT_STORE).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
  database.close();
  return drafts.sort((a, b) => b.updatedAt - a.updatedAt);
}

async function removeDraft(id) {
  const database = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(DRAFT_STORE, "readwrite");
    transaction.objectStore(DRAFT_STORE).delete(id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  database.close();
}

function collectDraft() {
  const data = new FormData(form);
  return {
    id: state.editingDraftId || createId(),
    title: String(data.get("title") || "").trim(),
    body: String(data.get("body") || "").trim(),
    category: String(data.get("category") || "日常"),
    files: state.photos.map((item) => item.file),
    updatedAt: Date.now(),
  };
}

function hasDraftContent(draft) {
  return Boolean(draft.title || draft.body || draft.files.length);
}

async function saveDraft({ silent = false } = {}) {
  const draft = collectDraft();
  if (!hasDraftContent(draft)) {
    if (!silent) setStatus(formStatus, "还没有可以保存的内容。", true);
    return false;
  }

  try {
    await writeDraft(draft);
    state.editingDraftId = draft.id;
    formTitle.textContent = "继续编辑草稿";
    resetButton.hidden = false;
    await renderDrafts();
    if (!silent) {
      showToast("草稿已保存到当前设备。");
      setStatus(formStatus, "草稿已保存。");
    }
    return true;
  } catch (error) {
    setStatus(formStatus, error.message || "草稿保存失败。", true);
    return false;
  }
}

async function renderDrafts() {
  let drafts = [];
  try {
    drafts = await readDrafts();
  } catch {
    draftList.innerHTML = '<p class="message-empty">当前浏览器无法使用本地草稿。</p>';
    return;
  }

  draftCount.textContent = String(drafts.length);
  if (!drafts.length) {
    draftList.innerHTML = '<p class="message-empty">还没有草稿。</p>';
    return;
  }

  draftList.innerHTML = drafts
    .map((draft) => {
      const date = new Intl.DateTimeFormat("zh-CN", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(draft.updatedAt));
      const label =
        draft.title ||
        draft.body.slice(0, 26) ||
        `${draft.files.length} 张照片`;
      return `
        <article class="quick-draft">
          <div>
            <h3>${escapeHtml(label)}</h3>
            <p>${draft.files.length} 张照片 · ${escapeHtml(draft.category)}</p>
            <time datetime="${new Date(draft.updatedAt).toISOString()}">${escapeHtml(date)}</time>
          </div>
          <div class="quick-draft__actions">
            <button type="button" data-edit-draft="${escapeHtml(draft.id)}">继续编辑</button>
            <button type="button" data-delete-draft="${escapeHtml(draft.id)}">删除</button>
          </div>
        </article>
      `;
    })
    .join("");

  draftList.querySelectorAll("[data-edit-draft]").forEach((button) => {
    button.addEventListener("click", () => openDraft(button.dataset.editDraft, drafts));
  });
  draftList.querySelectorAll("[data-delete-draft]").forEach((button) => {
    button.addEventListener("click", async () => {
      if (!window.confirm("确定删除这份本地草稿吗？")) return;
      try {
        await removeDraft(button.dataset.deleteDraft);
        if (state.editingDraftId === button.dataset.deleteDraft) resetForm();
        await renderDrafts();
      } catch {
        setStatus(formStatus, "草稿删除失败。", true);
      }
    });
  });
}

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character],
  );
}

function openDraft(id, drafts) {
  const draft = drafts.find((item) => item.id === id);
  if (!draft) return;
  resetForm({ keepEditingId: true });
  state.editingDraftId = draft.id;
  form.elements.title.value = draft.title || "";
  form.elements.body.value = draft.body || "";
  form.elements.category.value = draft.category || "日常";
  bodyCount.textContent = String(form.elements.body.value.length);
  addFiles(draft.files || []);
  formTitle.textContent = "继续编辑草稿";
  resetButton.hidden = false;
  document.getElementById("quick-form")?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

async function loadSharedFiles() {
  const params = new URLSearchParams(location.search);
  if (params.has("shared_error")) {
    history.replaceState(null, "", location.pathname);
    setStatus(formStatus, "系统分享内容读取失败，请直接选择照片。", true);
    return;
  }
  if (!params.has("shared")) return;
  history.replaceState(null, "", location.pathname);

  if (!("caches" in window)) {
    setStatus(formStatus, "当前浏览器不支持系统分享入口，请直接选择照片。", true);
    return;
  }

  try {
    const cache = await caches.open(SHARE_CACHE);
    const metaUrl = new URL("./__share-meta", location.href).href;
    const metaResponse = await cache.match(metaUrl);
    if (!metaResponse) {
      setStatus(formStatus, "没有找到分享的图片，请直接选择照片。");
      return;
    }

    const meta = await metaResponse.json();
    if (meta.title && !form.elements.title.value) {
      form.elements.title.value = String(meta.title).slice(0, 60);
    }
    if (meta.text && !form.elements.body.value) {
      form.elements.body.value = String(meta.text).slice(0, 600);
      bodyCount.textContent = String(form.elements.body.value.length);
    }
    const files = [];
    for (const fileUrl of meta.files || []) {
      const response = await cache.match(fileUrl);
      if (!response) continue;
      const blob = await response.blob();
      const rawName = response.headers.get("X-File-Name") || "shared-photo.jpg";
      let fileName = rawName;
      try {
        fileName = decodeURIComponent(rawName);
      } catch {}
      files.push(
        new File([blob], fileName, {
          type: blob.type || "image/jpeg",
          lastModified: Date.now(),
        }),
      );
      await cache.delete(fileUrl);
    }
    await cache.delete(metaUrl);
    addFiles(files);
    setStatus(formStatus, `已从系统分享接收 ${files.length} 张照片。`);
  } catch (error) {
    setStatus(formStatus, `分享照片读取失败：${error.message}`, true);
  }
}

function setupFileInput() {
  fileInput.addEventListener("change", () => {
    addFiles(fileInput.files);
    fileInput.value = "";
  });

  const dropzone = document.querySelector("[data-dropzone]");
  ["dragenter", "dragover"].forEach((name) => {
    dropzone.addEventListener(name, (event) => {
      event.preventDefault();
      dropzone.classList.add("is-dragging");
    });
  });
  ["dragleave", "drop"].forEach((name) => {
    dropzone.addEventListener(name, (event) => {
      event.preventDefault();
      dropzone.classList.remove("is-dragging");
    });
  });
  dropzone.addEventListener("drop", (event) => {
    addFiles(event.dataTransfer.files);
  });
}

function setupForm() {
  bodyInput.addEventListener("input", () => {
    bodyCount.textContent = String(bodyInput.value.length);
  });

  resetButton.addEventListener("click", () => resetForm());
  document.querySelector("[data-save-draft]").addEventListener("click", () => saveDraft());

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const publishButton = document.querySelector("[data-publish-button]");
    const draft = collectDraft();
    if (!hasDraftContent(draft)) {
      setStatus(formStatus, "请至少上传一张照片或写一点内容。", true);
      return;
    }

    if (state.store?.isCloud && !state.user) {
      await saveDraft({ silent: true });
      setStatus(formStatus, "发布前请先登录。内容已保存为本地草稿。", true);
      authCard.hidden = false;
      authCard.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const firstLine = draft.body.split(/\n|[。！？]/)[0].trim();
    const title = draft.title || firstLine.slice(0, 30) || "生活片段";
    const body = draft.body || "用一张照片记下今天。";

    publishButton.disabled = true;
    setStatus(formStatus, "正在压缩并发布照片…");
    try {
      await state.store.addPost({
        title,
        body,
        category: draft.category,
        imageFiles: draft.files,
      });
      if (state.editingDraftId) await removeDraft(state.editingDraftId);
      resetForm();
      await renderDrafts();
      showToast("生活记录已经发布。");
      setStatus(formStatus, "发布成功。");
    } catch (error) {
      await saveDraft({ silent: true });
      setStatus(
        formStatus,
        `${error.message || "发布失败"}。内容已保存为本地草稿。`,
        true,
      );
    } finally {
      publishButton.disabled = false;
    }
  });
}

function setupAuth() {
  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.store?.isCloud) return;
    const email = String(new FormData(authForm).get("email") || "").trim();
    if (!email) return;
    const button = authForm.querySelector('button[type="submit"]');
    button.disabled = true;
    setStatus(authStatus, "正在发送登录链接…");
    try {
      await state.store.signInWithEmail(
        email,
        `${location.origin}${location.pathname}?from=login`,
      );
      setStatus(authStatus, "登录链接已发送，请打开邮箱并点击链接。");
    } catch (error) {
      setStatus(authStatus, error.message || "登录链接发送失败。", true);
    } finally {
      button.disabled = false;
    }
  });
}

function setupInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.installPrompt = event;
    installButton.hidden = false;
  });

  installButton.addEventListener("click", async () => {
    if (!state.installPrompt) return;
    state.installPrompt.prompt();
    await state.installPrompt.userChoice;
    state.installPrompt = null;
    installButton.hidden = true;
  });

  window.addEventListener("appinstalled", () => {
    state.installPrompt = null;
    installButton.hidden = true;
  });

  if (window.matchMedia("(display-mode: standalone)").matches) {
    installButton.hidden = true;
  }
}

async function init() {
  registerServiceWorker();
  setupFileInput();
  setupForm();
  setupAuth();
  setupInstallPrompt();
  updateNetworkStatus();
  window.addEventListener("online", updateNetworkStatus);
  window.addEventListener("offline", updateNetworkStatus);
  renderPreviews();

  state.store = await createStore();
  if (state.store.isCloud) {
    state.user = await state.store.getUser();
    state.store.onAuthStateChange((user) => {
      state.user = user;
      updateMode();
    });
  }
  updateMode();
  await loadSharedFiles();
  await renderDrafts();
  updateMode();
}

init().catch((error) => {
  console.error(error);
  setStatus(formStatus, `页面初始化失败：${error.message}`, true);
});
