import { createStore } from "./store.js";

const MODULE_CONFIG = {
  study: {
    label: "书房 · 书架",
    kind: "book",
    titleLabel: "书名",
    subtitleLabel: "作者",
  },
  music: {
    label: "琴房 · 歌单",
    kind: "song",
    titleLabel: "歌曲名",
    subtitleLabel: "歌手",
  },
};

const authPanel = document.querySelector("[data-studio-auth]");
const authForm = document.querySelector("[data-studio-login]");
const authMessage = document.querySelector("[data-studio-auth-message]");
const workspace = document.querySelector("[data-studio-workspace]");
const deniedPanel = document.querySelector("[data-studio-denied]");
const userLabel = document.querySelector("[data-studio-user]");
const itemForm = document.querySelector("[data-item-form]");
const placeSelect = itemForm.elements.placeId;
const titleLabel = document.querySelector("[data-field-title-label]");
const subtitleLabel = document.querySelector("[data-field-subtitle-label]");
const audioField = document.querySelector("[data-audio-field]");
const editorTitle = document.querySelector("[data-editor-title]");
const libraryTitle = document.querySelector("[data-library-title]");
const formMessage = document.querySelector("[data-studio-form-message]");
const itemsRoot = document.querySelector("[data-studio-items]");
const submitButton = document.querySelector("[data-item-submit]");
const cancelEditButton = document.querySelector("[data-editor-cancel]");

const state = {
  store: null,
  user: null,
  admin: false,
  items: [],
  editingId: null,
};

function setMessage(node, message, isError = false) {
  node.textContent = message;
  node.classList.toggle("is-error", isError);
}

function currentModule() {
  return MODULE_CONFIG[placeSelect.value] || MODULE_CONFIG.study;
}

function updateModuleLabels() {
  const module = currentModule();
  titleLabel.textContent = module.titleLabel;
  subtitleLabel.textContent = module.subtitleLabel;
  libraryTitle.textContent = module.label;
  if (audioField) audioField.hidden = placeSelect.value !== "music";
}

function resetForm() {
  state.editingId = null;
  itemForm.reset();
  placeSelect.value = "study";
  itemForm.elements.sortOrder.value = "0";
  itemForm.elements.isPublished.checked = true;
  editorTitle.textContent = "添加内容";
  submitButton.textContent = "添加到网站";
  cancelEditButton.hidden = true;
  updateModuleLabels();
}

function showLoggedOut() {
  authPanel.hidden = false;
  workspace.hidden = true;
  deniedPanel.hidden = true;
}

async function showLoggedIn() {
  authPanel.hidden = true;
  state.admin = await state.store.isSiteAdmin();
  workspace.hidden = !state.admin;
  deniedPanel.hidden = state.admin;
  userLabel.textContent = state.user?.email || "已登录";
  if (!state.admin) {
    setMessage(authMessage, "账号已验证，但没有内容管理权限。", true);
    return;
  }
  await loadItems();
}

function createItemElement(item) {
  const article = document.createElement("article");
  article.className = "studio-item";
  const top = document.createElement("div");
  top.className = "studio-item__top";
  const copy = document.createElement("div");
  const title = document.createElement("h3");
  title.textContent = item.title;
  copy.append(title);
  if (item.subtitle) {
    const subtitle = document.createElement("p");
    subtitle.className = "studio-item__meta";
    subtitle.textContent = item.subtitle;
    copy.append(subtitle);
  }
  const actions = document.createElement("div");
  actions.className = "studio-item__actions";
  const edit = document.createElement("button");
  edit.type = "button";
  edit.textContent = "编辑";
  edit.addEventListener("click", () => startEdit(item));
  const remove = document.createElement("button");
  remove.type = "button";
  remove.dataset.delete = "true";
  remove.textContent = "删除";
  remove.addEventListener("click", () => removeItem(item));
  actions.append(edit, remove);
  top.append(copy, actions);
  article.append(top);

  if (item.description) {
    const description = document.createElement("p");
    description.textContent = item.description;
    article.append(description);
  }
  if (!item.is_published) {
    const draft = document.createElement("p");
    draft.className = "studio-item__meta";
    draft.textContent = "草稿 · 网站中暂不显示";
    article.append(draft);
  }
  return article;
}

function renderItems() {
  if (!state.items.length) {
    const empty = document.createElement("p");
    empty.className = "studio-empty";
    empty.textContent = "这里还没有内容，可以从左侧添加第一条。";
    itemsRoot.replaceChildren(empty);
    return;
  }
  itemsRoot.replaceChildren(...state.items.map(createItemElement));
}

async function loadItems() {
  const module = currentModule();
  itemsRoot.innerHTML = '<p class="studio-empty">正在读取内容…</p>';
  try {
    state.items = await state.store.getPlaceItems(placeSelect.value);
    renderItems();
  } catch (error) {
    itemsRoot.innerHTML = '<p class="studio-empty">内容读取失败，请刷新重试。</p>';
    setMessage(formMessage, error.message || "内容读取失败。", true);
  }
}

function startEdit(item) {
  state.editingId = item.id;
  itemForm.elements.title.value = item.title || "";
  itemForm.elements.subtitle.value = item.subtitle || "";
  itemForm.elements.description.value = item.description || "";
  itemForm.elements.linkUrl.value = item.link_url || "";
  itemForm.elements.audioUrl.value = item.audio_url || "";
  itemForm.elements.sortOrder.value = String(item.sort_order ?? 0);
  itemForm.elements.isPublished.checked = item.is_published !== false;
  editorTitle.textContent = "编辑内容";
  submitButton.textContent = "保存修改";
  cancelEditButton.hidden = false;
  itemForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

async function removeItem(item) {
  if (!window.confirm(`确定删除“${item.title}”吗？`)) return;
  try {
    await state.store.deletePlaceItem(item.id);
    if (state.editingId === item.id) resetForm();
    await loadItems();
    setMessage(formMessage, "内容已删除。");
  } catch (error) {
    setMessage(formMessage, error.message || "删除失败。", true);
  }
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = String(new FormData(authForm).get("email") || "").trim();
  if (!email) {
    setMessage(authMessage, "请输入邮箱。", true);
    return;
  }
  const button = authForm.querySelector("button");
  button.disabled = true;
  setMessage(authMessage, "正在发送登录链接…");
  try {
    await state.store.signInWithEmail(
      email,
      `${location.origin}${location.pathname}`,
    );
    setMessage(authMessage, "登录链接已发送，请打开邮箱并点击链接。");
  } catch (error) {
    setMessage(authMessage, error.message || "登录链接发送失败。", true);
  } finally {
    button.disabled = false;
  }
});

itemForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(itemForm);
  const module = currentModule();
  const title = String(formData.get("title") || "").trim();
  if (!title) {
    setMessage(formMessage, `请填写${module.titleLabel}。`, true);
    return;
  }
  const item = {
    place_id: placeSelect.value,
    kind: module.kind,
    title,
    subtitle: String(formData.get("subtitle") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    link_url: String(formData.get("linkUrl") || "").trim() || null,
    audio_url: String(formData.get("audioUrl") || "").trim() || null,
    sort_order: Number(formData.get("sortOrder")) || 0,
    is_published: formData.get("isPublished") === "on",
  };
  submitButton.disabled = true;
  setMessage(formMessage, state.editingId ? "正在保存…" : "正在添加…");
  try {
    if (state.editingId) {
      await state.store.updatePlaceItem(state.editingId, item);
    } else {
      await state.store.addPlaceItem(item);
    }
    resetForm();
    await loadItems();
    setMessage(formMessage, "内容已保存。");
  } catch (error) {
    setMessage(formMessage, error.message || "保存失败。", true);
  } finally {
    submitButton.disabled = false;
  }
});

placeSelect.addEventListener("change", async () => {
  resetForm();
  updateModuleLabels();
  await loadItems();
});

cancelEditButton.addEventListener("click", () => {
  resetForm();
  setMessage(formMessage, "");
});

document.querySelector("[data-studio-refresh]").addEventListener("click", loadItems);

document.querySelectorAll("[data-studio-logout]").forEach((button) => {
  button.addEventListener("click", async () => {
    await state.store.signOut();
    state.user = null;
    showLoggedOut();
    setMessage(authMessage, "已退出登录。");
  });
});

async function init() {
  state.store = await createStore();
  if (!state.store.isCloud) {
    authPanel.hidden = true;
    workspace.hidden = true;
    deniedPanel.hidden = false;
    deniedPanel.querySelector("h2").textContent = "内容工作室尚未连接";
    deniedPanel.querySelector("p").textContent =
      "Supabase 配置不可用，请先检查网站配置。";
    return;
  }
  state.store.onAuthStateChange(async (user) => {
    state.user = user;
    if (user) await showLoggedIn();
    else showLoggedOut();
  });
  state.user = await state.store.getUser();
  if (state.user) await showLoggedIn();
  else showLoggedOut();
  updateModuleLabels();
}

init().catch((error) => {
  authPanel.hidden = true;
  workspace.hidden = true;
  deniedPanel.hidden = false;
  deniedPanel.querySelector("h2").textContent = "工作室初始化失败";
  deniedPanel.querySelector("p").textContent = error.message || "请刷新后重试。";
});
