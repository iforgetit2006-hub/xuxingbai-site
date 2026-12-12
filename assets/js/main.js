import { initLifeMap } from "./three-scene.js?v=20261212-30";
import { createStore } from "./store.js?v=20261212-30";
import { initGuideGuide } from "./guide.js?v=20261212-30";

const state = {
  site: null,
  life: [],
  works: [],
  messages: [],
  filter: "全部",
  store: null,
  user: null,
};

const lifeGrid = document.querySelector("[data-life-grid]");
const workList = document.querySelector("[data-work-list]");
const filterBar = document.querySelector("[data-filters]");
const messageList = document.querySelector("[data-message-list]");
const messageForm = document.querySelector("[data-message-form]");
const messageInput = document.querySelector("[data-message-input]");
const messageCount = document.querySelector("[data-message-count]");
const messageFormStatus = document.querySelector("[data-message-form-status]");
const publishForm = document.querySelector("[data-publish-form]");
const publishDialog = document.querySelector("[data-publish-dialog]");
const publishStatus = document.querySelector("[data-publish-status]");
const authDialog = document.querySelector("[data-auth-dialog]");
const authForm = document.querySelector("[data-auth-form]");
const authStatus = document.querySelector("[data-auth-status]");
const storyDialog = document.querySelector("[data-story-dialog]");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  navigator.serviceWorker
    .register("./sw.js", { scope: "./" })
    .catch((error) => console.warn("PWA 离线功能注册失败。", error));
}

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 },
);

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

function safeHref(value, fallback = "#") {
  const href = String(value ?? "").trim();
  if (
    href.startsWith("#") ||
    href.startsWith("./") ||
    href.startsWith("/") ||
    href.startsWith("data:image/") ||
    /^(https?:|mailto:)/i.test(href)
  ) {
    return href;
  }
  return fallback;
}

async function loadJson(path, fallback) {
  try {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    console.warn(`无法读取 ${path}`, error);
    return fallback;
  }
}

function hydrateSite(site) {
  state.site = site;
  document.querySelectorAll("[data-site]").forEach((node) => {
    const key = node.dataset.site;
    if (site[key]) node.textContent = site[key];
  });

  const email = String(site.email || "");
  document.querySelectorAll('[data-site-href="email"]').forEach((node) => {
    node.href = email ? `mailto:${email}` : "#community";
  });

  document.querySelectorAll("[data-current-year]").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });

  document.title = `${site.name} · 生活现场`;
  const description = document.querySelector('meta[name="description"]');
  if (description) {
    description.content = site.intro;
  }

  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) {
    ogTitle.content = `${site.name} · 生活现场`;
  }
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) {
    ogDescription.content = site.intro;
  }

  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical && site.domain) {
    canonical.href = site.domain;
  }
}

function itemTime(value) {
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

function postImages(item) {
  if (Array.isArray(item?.images) && item.images.length) {
    return item.images.filter(Boolean);
  }
  return item?.image ? [item.image] : ["./media/life/quiet-morning.svg"];
}

function formatDate(value, includeYear = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value || "");
  return new Intl.DateTimeFormat("zh-CN", {
    year: includeYear ? "numeric" : undefined,
    month: "short",
    day: "numeric",
  }).format(date);
}

function relativeTime(value) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (seconds < 60) return "刚刚";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟前`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} 小时前`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} 天前`;
  return formatDate(value, true);
}

function mergeById(seedItems, remoteItems) {
  const seen = new Set();
  return [...seedItems, ...remoteItems].filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function observeReveal(element) {
  element.dataset.reveal = "";
  if (reduceMotion.matches) {
    element.classList.add("is-visible");
    return;
  }
  revealObserver.observe(element);
}

function renderFilters() {
  const categories = ["全部", ...new Set(state.life.map((item) => item.category))];
  filterBar.innerHTML = categories
    .map(
      (category) => `
        <button
          class="filter-button"
          type="button"
          aria-pressed="${category === state.filter}"
          data-filter="${escapeHtml(category)}"
        >
          ${escapeHtml(category)}
        </button>
      `,
    )
    .join("");

  filterBar.querySelectorAll("[data-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.filter;
      filterBar.querySelectorAll("[data-filter]").forEach((item) => {
        item.setAttribute("aria-pressed", String(item === button));
      });
      renderLife();
    });
  });
}

function renderLife() {
  const items = state.life
    .filter((item) => state.filter === "全部" || item.category === state.filter)
    .sort((a, b) => itemTime(b.date) - itemTime(a.date));

  if (!items.length) {
    lifeGrid.innerHTML = '<p class="empty-state">这个分类还没有记录，下一次也许就从今天开始。</p>';
    return;
  }

  lifeGrid.innerHTML = items
    .map(
      (item, index) => `
        <article
          class="life-card${item.featured ? " life-card--featured" : ""}"
          data-story-id="${escapeHtml(item.id)}"
          tabindex="0"
          role="button"
          aria-label="阅读：${escapeHtml(item.title)}"
        >
          <img
            class="life-card__image"
            src="${escapeHtml(safeHref(postImages(item)[0], "./media/life/quiet-morning.svg"))}"
            alt="${escapeHtml(item.alt || item.title)}"
            loading="${index < 2 ? "eager" : "lazy"}"
            decoding="async"
          >
          <div class="life-card__top">
            <span>${escapeHtml(formatDate(item.date))}</span>
            <span class="life-card__category">${escapeHtml(item.category)}</span>
          </div>
          <div class="life-card__body">
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.body)}</p>
            <span class="life-card__open">阅读这一条 <span aria-hidden="true">↗</span></span>
          </div>
        </article>
      `,
    )
    .join("");

  lifeGrid.querySelectorAll(".life-card").forEach((card) => {
    const open = () => openStory(card.dataset.storyId);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
    observeReveal(card);
  });
}

function renderWorks() {
  if (!state.works.length) {
    workList.innerHTML = '<p class="empty-state">作品正在整理中。</p>';
    return;
  }

  workList.innerHTML = state.works
    .map(
      (work, index) => `
        <a class="work-item" href="${escapeHtml(safeHref(work.link))}">
          <span class="work-item__index">${String(index + 1).padStart(2, "0")} / ${escapeHtml(work.year)}</span>
          <div>
            <h3 class="work-item__title">${escapeHtml(work.title)}</h3>
            <p class="work-item__meta">${escapeHtml(work.meta)}</p>
          </div>
          <p class="work-item__summary">${escapeHtml(work.summary)}</p>
          <span class="work-item__arrow" aria-hidden="true">↗</span>
        </a>
      `,
    )
    .join("");

  workList.querySelectorAll(".work-item").forEach(observeReveal);
}

function mergeMessage(item) {
  if (!item?.id || state.messages.some((message) => message.id === item.id)) return;
  state.messages = [item, ...state.messages]
    .sort((a, b) => itemTime(b.created_at) - itemTime(a.created_at))
    .slice(0, 100);
  renderMessages();
}

function renderMessages() {
  if (!state.messages.length) {
    messageList.innerHTML = '<p class="message-empty">还没有留言。你可以成为第一个坐下来聊天的人。</p>';
    return;
  }

  messageList.innerHTML = state.messages
    .map((item) => {
      const firstLetter = Array.from(String(item.name || "访"))[0] || "访";
      return `
        <article class="message-card">
          <span class="message-card__avatar" aria-hidden="true">${escapeHtml(firstLetter)}</span>
          <div>
            <div class="message-card__head">
              <strong>${escapeHtml(item.name)}</strong>
              <time datetime="${escapeHtml(item.created_at)}" title="${escapeHtml(formatDate(item.created_at, true))}">
                ${escapeHtml(relativeTime(item.created_at))}
              </time>
            </div>
            <p>${escapeHtml(item.message)}</p>
          </div>
        </article>
      `;
    })
    .join("");
}

function openStory(id) {
  const item = state.life.find((entry) => entry.id === id);
  if (!item) return;

  const images = postImages(item);
  const image = storyDialog.querySelector("[data-dialog-image]");
  image.src = safeHref(images[0], "./media/life/quiet-morning.svg");
  image.alt = item.alt || item.title;
  const thumbs = storyDialog.querySelector("[data-dialog-thumbs]");
  thumbs.innerHTML =
    images.length > 1
      ? images
          .map(
            (source, index) => `
              <button
                class="story-dialog__thumb"
                type="button"
                data-story-image="${escapeHtml(source)}"
                aria-pressed="${index === 0}"
                aria-label="查看第 ${index + 1} 张照片"
              >
                <img src="${escapeHtml(safeHref(source, "./media/life/quiet-morning.svg"))}" alt="">
              </button>
            `,
          )
          .join("")
      : "";
  thumbs.querySelectorAll("[data-story-image]").forEach((button) => {
    button.addEventListener("click", () => {
      image.src = button.dataset.storyImage;
      thumbs.querySelectorAll("[data-story-image]").forEach((itemButton) => {
        itemButton.setAttribute("aria-pressed", String(itemButton === button));
      });
    });
  });
  storyDialog.querySelector("[data-dialog-meta]").textContent =
    `${formatDate(item.date, true)} · ${item.category}`;
  storyDialog.querySelector("[data-dialog-title]").textContent = item.title;
  storyDialog.querySelector("[data-dialog-text]").textContent = item.body;
  openDialog(storyDialog);
}

function openDialog(dialog) {
  if (!dialog) return;
  if (!dialog.open) dialog.showModal();
}

function closeDialog(dialog) {
  if (dialog?.open) dialog.close();
}

function setFormMessage(node, message, isError = false) {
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
  window.setTimeout(() => toast.remove(), 3200);
}

function displayUserName(user) {
  return (
    user?.user_metadata?.display_name ||
    user?.email?.split("@")[0] ||
    ""
  );
}

function updateAccountUI() {
  const store = state.store;
  if (!store) return;

  document.querySelectorAll("[data-backend-label]").forEach((node) => {
    node.textContent = store.label;
  });
  document.querySelectorAll("[data-publish-backend-label]").forEach((node) => {
    node.textContent = store.label;
  });

  const hint = document.querySelector("[data-message-hint]");
  if (store.isCloud && !state.user) {
    if (hint) hint.textContent = "云端模式需要先使用邮箱登录，再参与交流。";
    setFormMessage(messageFormStatus, "请先在“账号设置”中完成邮箱登录。");
  } else if (store.isCloud) {
    if (hint) hint.textContent = `已登录为 ${displayUserName(state.user) || state.user.email}。`;
    setFormMessage(messageFormStatus, "");
  } else {
    if (hint) hint.textContent = "无需注册即可体验；配置云端后会启用登录验证。";
    setFormMessage(messageFormStatus, "");
  }

  document.querySelectorAll("[data-author-name]").forEach((input) => {
    if (state.user && !input.value) {
      input.value = displayUserName(state.user);
    }
  });

  const mode = document.querySelector("[data-auth-mode]");
  if (mode) {
    mode.textContent = store.isCloud
      ? state.user
        ? `已登录 · ${state.user.email}`
        : "Supabase 已连接 · 等待邮箱登录"
      : "本地演示模式 · 仅保存到当前浏览器";
  }

  const emailInput = authForm?.elements.email;
  const authSubmit = authForm?.querySelector("[data-auth-submit]");
  if (emailInput) emailInput.disabled = !store.isCloud;
  if (authSubmit) authSubmit.disabled = !store.isCloud;
}

async function initializeStore() {
  state.store = await createStore();

  const [seedLife, seedWorks, seedMessages, remotePosts, remoteMessages] =
    await Promise.all([
      state.seedLife,
      state.seedWorks,
      state.seedMessages,
      state.store.getPosts().catch((error) => {
        console.warn("生活记录读取失败", error);
        return [];
      }),
      state.store.getMessages().catch((error) => {
        console.warn("留言读取失败", error);
        return [];
      }),
    ]);

  state.life = mergeById(seedLife, remotePosts);
  state.works = seedWorks;
  state.messages = mergeById(seedMessages, remoteMessages).sort(
    (a, b) => itemTime(b.created_at) - itemTime(a.created_at),
  );

  if (state.store.isCloud) {
    state.user = await state.store.getUser();
    state.store.onAuthStateChange((user) => {
      state.user = user;
      updateAccountUI();
    });
    state.store.subscribeMessages(mergeMessage);
  }

  updateAccountUI();
}

function setupNavigation() {
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav]");
  const header = document.querySelector("[data-header]");

  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", "false");
    });
  });

  const updateHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
}

function setupPrimaryMapEntry() {
  const button = document.querySelector("[data-enter-map]");
  const map = document.querySelector("[data-life-map]");
  const tourButton = document.querySelector("[data-map-tour]");
  if (!button || !map || !tourButton) return;
  button.addEventListener("click", () => {
    map.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "center",
    });
    window.setTimeout(
      () => tourButton.click(),
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420,
    );
  });
}

function showMapFallback(error) {
  if (error) console.warn("3D 生活地图不可用，显示静态回退内容。", error);
  const title = document.querySelector("[data-map-fallback-title]");
  const copy = document.querySelector("[data-map-fallback-copy]");
  if (title) title.textContent = "当前设备未加载 3D";
  if (copy) {
    copy.textContent =
      "地图交互暂时不可用，你仍可以通过下方生活记录和作品继续了解这里。";
  }
}

function setupDialogs() {
  const publishOpen = document.querySelector("[data-open-publish]");
  const authOpen = document.querySelector("[data-open-auth]");

  publishOpen.addEventListener("click", () => {
    if (state.store?.isCloud && !state.user) {
      setFormMessage(authStatus, "请先完成邮箱登录，再发布生活记录。");
      openDialog(authDialog);
      return;
    }
    setFormMessage(publishStatus, "");
    openDialog(publishDialog);
  });

  authOpen.addEventListener("click", () => {
    setFormMessage(authStatus, "");
    openDialog(authDialog);
  });

  document.querySelector("[data-publish-close]").addEventListener("click", () => {
    closeDialog(publishDialog);
  });
  document.querySelector("[data-auth-close]").addEventListener("click", () => {
    closeDialog(authDialog);
  });
  document.querySelector("[data-dialog-close]").addEventListener("click", () => {
    closeDialog(storyDialog);
  });

  [storyDialog, publishDialog, authDialog].forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      const rect = dialog.getBoundingClientRect();
      const outside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      if (outside) closeDialog(dialog);
    });
  });
}

function setupForms() {
  messageInput.addEventListener("input", () => {
    messageCount.textContent = `${messageInput.value.length} / 240`;
  });

  messageForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = messageForm.querySelector('button[type="submit"]');
    const data = new FormData(messageForm);
    const name = String(data.get("name") || "").trim();
    const message = String(data.get("message") || "").trim();

    if (!name || !message) {
      setFormMessage(messageFormStatus, "请填写称呼和留言。", true);
      return;
    }
    if (state.store.isCloud && !state.user) {
      setFormMessage(messageFormStatus, "请先使用邮箱登录。", true);
      openDialog(authDialog);
      return;
    }

    submit.disabled = true;
    setFormMessage(messageFormStatus, "正在留下这句话…");
    try {
      const item = await state.store.addMessage({ name, message });
      mergeMessage(item);
      messageInput.value = "";
      messageCount.textContent = "0 / 240";
      setFormMessage(messageFormStatus, "留言已经发布。");
    } catch (error) {
      setFormMessage(
        messageFormStatus,
        error?.message || "留言发布失败，请稍后再试。",
        true,
      );
    } finally {
      submit.disabled = false;
    }
  });

  publishForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = publishForm.querySelector('button[type="submit"]');
    const data = new FormData(publishForm);
    const title = String(data.get("title") || "").trim();
    const body = String(data.get("body") || "").trim();
    const category = String(data.get("category") || "日常");
    const imageFiles = data
      .getAll("image")
      .filter((file) => file instanceof File && file.size > 0);

    if (!title || !body) {
      setFormMessage(publishStatus, "请填写标题和内容。", true);
      return;
    }
    if (state.store.isCloud && !state.user) {
      setFormMessage(publishStatus, "请先使用邮箱登录。", true);
      return;
    }

    submit.disabled = true;
    setFormMessage(publishStatus, "正在保存这一段生活…");
    try {
      const post = await state.store.addPost({
        title,
        body,
        category,
        imageFiles,
      });
      state.life = mergeById([post], state.life);
      state.filter = "全部";
      renderFilters();
      renderLife();
      publishForm.reset();
      closeDialog(publishDialog);
      showToast("新的生活记录已经发布。");
    } catch (error) {
      setFormMessage(
        publishStatus,
        error?.message || "发布失败，请检查图片或网络后重试。",
        true,
      );
    } finally {
      submit.disabled = false;
    }
  });

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.store?.isCloud) {
      setFormMessage(
        authStatus,
        "尚未配置 Supabase。请先填写 config/supabase.json，再按 SUPABASE_SETUP.md 执行数据库脚本。",
        true,
      );
      return;
    }

    const email = String(new FormData(authForm).get("email") || "").trim();
    if (!email) {
      setFormMessage(authStatus, "请输入邮箱。", true);
      return;
    }

    const submit = authForm.querySelector("[data-auth-submit]");
    submit.disabled = true;
    setFormMessage(authStatus, "正在发送登录链接…");
    try {
      await state.store.signInWithEmail(email);
      setFormMessage(authStatus, "登录链接已发送。请打开邮箱并点击链接后返回本站。");
    } catch (error) {
      setFormMessage(
        authStatus,
        error?.message || "登录链接发送失败。",
        true,
      );
    } finally {
      submit.disabled = false;
    }
  });
}

function setupReveals() {
  document.querySelectorAll("[data-reveal]").forEach((element) => {
    if (reduceMotion.matches) {
      element.classList.add("is-visible");
    } else {
      revealObserver.observe(element);
    }
  });
}

async function init() {
  registerServiceWorker();
  setupNavigation();
  setupPrimaryMapEntry();
  setupDialogs();
  setupForms();
  setupReveals();
  const mapInit = initLifeMap(document.querySelector("[data-map-canvas]"), {
    getStore: () => state.store,
  });
  Promise.resolve(mapInit)
    .then((ready) => {
      if (ready === false) showMapFallback();
    })
    .catch(showMapFallback);
  initGuideGuide().catch((error) => {
    console.warn("3D 导游初始化失败。", error);
  });

  const [site, seedLife, seedWorks, seedMessages] = await Promise.all([
    loadJson("./content/site.json", {
      name: "Xuxingbai",
      intro: "记录生活、见闻、爱好与作品的个人网站。",
      email: "",
      domain: "https://xuxingbai.com.cn",
    }),
    loadJson("./content/life.json", []),
    loadJson("./content/works.json", []),
    loadJson("./content/messages.json", []),
  ]);

  hydrateSite(site);
  state.seedLife = seedLife.map((item) => ({
    ...item,
    images: Array.isArray(item.images) && item.images.length
      ? item.images
      : item.image
        ? [item.image]
        : [],
  }));
  state.seedWorks = seedWorks;
  state.seedMessages = seedMessages;

  try {
    await initializeStore();
  } catch (error) {
    console.error(error);
    state.store = {
      mode: "local",
      label: "连接失败 · 当前内容只保存在浏览器",
      isCloud: false,
      getPosts: async () => [],
      getMessages: async () => [],
      addPost: async () => {
        throw new Error("存储服务初始化失败。");
      },
      addMessage: async () => {
        throw new Error("存储服务初始化失败。");
      },
      getUser: async () => null,
      onAuthStateChange: () => () => {},
      subscribeMessages: () => () => {},
      signInWithEmail: async () => {
        throw new Error("存储服务初始化失败。");
      },
    };
    state.life = seedLife;
    state.works = seedWorks;
    state.messages = seedMessages;
    updateAccountUI();
  }

  renderFilters();
  renderLife();
  renderWorks();
  renderMessages();
}

init().catch((error) => {
  console.error(error);
  lifeGrid.innerHTML =
    '<p class="error-state">网站内容加载失败，请确认当前目录通过本地预览脚本或静态服务器打开。</p>';
  workList.innerHTML = "";
});
