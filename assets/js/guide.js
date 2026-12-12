const defaultConfig = {
  name: "阿衡",
  greeting: "你好，我是阿衡，你的 3D 生活导游。欢迎来到我的空间。",
  intro: [
    "你好，我是阿衡，你的 3D 生活导游。欢迎来到我的空间。",
    "欢迎来到我的空间。这里收藏足球、吉他、阅读，以及书房、琴房、球场和家里的日常。",
  ],
  sections: {},
  tour: [],
};

async function loadGuideConfig() {
  try {
    const response = await fetch("./content/guide.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return { ...defaultConfig, ...(await response.json()) };
  } catch (error) {
    console.warn("导览配置读取失败，使用默认设置。", error);
    return defaultConfig;
  }
}

export async function initGuideGuide() {
  const root = document.querySelector("[data-guide]");
  const panel = document.querySelector("[data-guide-panel]");
  const launcher = document.querySelector("[data-guide-launcher]");
  const collapse = document.querySelector("[data-guide-collapse]");
  const tourButton = document.querySelector("[data-guide-tour]");
  const message = document.querySelector("[data-guide-message]");
  const avatar = document.querySelector("[data-guide-avatar]");
  const avatarImage = avatar?.querySelector(".guide-avatar__image");
  const avatar3dHost = avatar?.querySelector("[data-guide-avatar-3d]");
  if (!root || !panel || !launcher || !tourButton || !message || !avatar) return;

  let config = defaultConfig;
  const configPromise = loadGuideConfig();
  message.textContent = config.greeting;
  launcher.setAttribute("aria-label", `打开${config.name}的导览`);
  configPromise.then((loadedConfig) => {
    config = loadedConfig;
    launcher.setAttribute("aria-label", `打开${config.name}的导览`);
    if (!introPlayed) message.textContent = config.greeting;
  });

  let isOpen = false;
  let tourIndex = -1;
  let touring = false;
  let currentSection = "top";
  let pointerFrame = 0;
  let avatar3dPromise = null;
  let avatar3dController = null;
  let introPlayed = false;
  const introTimers = [];

  function ensureAvatar3d() {
    if (!avatar3dHost || avatar3dPromise) return avatar3dPromise;
    avatar3dPromise = import("./guide-avatar-3d.js?v=20261212-23")
      .then(({ initGuideAvatar3D }) => initGuideAvatar3D(avatar3dHost))
      .then((controller) => {
        avatar3dController = controller;
        avatar.classList.add("is-3d");
        controller.setActive(isOpen);
        if (isOpen) controller.celebrate();
        return controller;
      })
      .catch((error) => {
        console.warn("导游 3D 模型加载失败，继续显示静态头像。", error);
        return null;
      });
    return avatar3dPromise;
  }

  const openGuide = () => {
    isOpen = true;
    root.classList.add("is-open");
    launcher.setAttribute("aria-expanded", "true");
    ensureAvatar3d().then((controller) => controller?.setActive(true));
    gesture();
    playIntro();
  };

  const closeGuide = () => {
    isOpen = false;
    root.classList.remove("is-open");
    launcher.setAttribute("aria-expanded", "false");
    avatar3dController?.setActive(false);
  };

  const setMessage = (text) => {
    message.style.opacity = "0";
    window.setTimeout(
      () => {
        message.textContent = text;
        message.style.opacity = "1";
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 120,
    );
  };

  function playIntro() {
    if (introPlayed) return;
    introPlayed = true;
    const lines =
      Array.isArray(config.intro) && config.intro.length
        ? config.intro
        : [config.greeting];
    lines.forEach((text, index) => {
      const timer = window.setTimeout(() => {
        if (!isOpen) return;
        setMessage(text);
        gesture();
        avatar3dController?.celebrate();
      }, index * (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 900 : 2400));
      introTimers.push(timer);
    });
  }

  function gesture() {
    avatar.classList.remove("is-gesturing");
    void avatar.offsetWidth;
    avatar.classList.add("is-gesturing");
    avatar3dController?.celebrate();
    window.setTimeout(() => avatar.classList.remove("is-gesturing"), 900);
  }

  launcher.addEventListener("click", openGuide);
  collapse.addEventListener("click", closeGuide);
  window.addEventListener("life-map:select", () => {
    closeGuide();
  });

  tourButton.addEventListener("click", () => {
    introTimers.forEach((timer) => window.clearTimeout(timer));
    if (!config.tour?.length) return;
    touring = true;
    tourIndex += 1;
    if (tourIndex >= config.tour.length) tourIndex = 0;

    const step = config.tour[tourIndex];
    const nextStep = config.tour[tourIndex + 1];
    document.getElementById(step.target)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
    setMessage(step.message);
    tourButton.textContent = nextStep
      ? `下一站 · ${nextStep.label}`
      : "从头再逛";
    gesture();
    window.setTimeout(() => {
      touring = false;
    }, 1200);
  });

  const sections = ["top", "life", "community", "works", "about", "contact"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      if (touring) return;
      const visibleEntry = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visibleEntry || visibleEntry.target.id === currentSection) return;
      currentSection = visibleEntry.target.id;
      const nextMessage = config.sections?.[currentSection];
      if (nextMessage) setMessage(nextMessage);
    },
    { threshold: [0.32, 0.58] },
  );
  sections.forEach((section) => sectionObserver.observe(section));

  avatar.addEventListener(
    "pointermove",
    (event) => {
      if (
        !avatarImage ||
        avatar.classList.contains("is-3d") ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }
      window.cancelAnimationFrame(pointerFrame);
      pointerFrame = window.requestAnimationFrame(() => {
        const rect = avatar.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        avatarImage.style.setProperty("--guide-rotate-y", `${x * 7}deg`);
        avatarImage.style.setProperty("--guide-rotate-x", `${y * -5}deg`);
        avatarImage.style.setProperty("--guide-shift-x", `${x * 3}px`);
      });
    },
    { passive: true },
  );

  avatar.addEventListener("pointerleave", () => {
    avatarImage?.style.setProperty("--guide-rotate-y", "0deg");
    avatarImage?.style.setProperty("--guide-rotate-x", "0deg");
    avatarImage?.style.setProperty("--guide-shift-x", "0px");
  });

  window.setTimeout(() => {
    if (!isOpen) openGuide();
  }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 500 : 1100);

  window.addEventListener(
    "pagehide",
    () => {
      sectionObserver.disconnect();
      avatar3dController?.dispose();
      introTimers.forEach((timer) => window.clearTimeout(timer));
      window.cancelAnimationFrame(pointerFrame);
    },
    { once: true },
  );
}
