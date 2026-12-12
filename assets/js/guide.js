const defaultConfig = {
  name: "阿衡",
  greeting: "嗨，欢迎来到我的空间！我是阿衡，很高兴见到你。",
  intro: [
    "嗨，欢迎来到我的空间！我是阿衡，你的 3D 生活导游，很高兴见到你。",
    "这里可以逛书房、琴房、球场和家里的日常。想去哪里，我带你去！",
  ],
  sections: {},
  tour: [],
};

const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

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
  const voiceButton = document.querySelector("[data-guide-voice]");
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
  let autoCollapseTimer = 0;
  const introTimers = [];
  const speech = "speechSynthesis" in window ? window.speechSynthesis : null;
  const guideAudio = new Audio();
  guideAudio.preload = "auto";
  let voices = speech?.getVoices?.() || [];
  let voiceFiles = {};
  let voiceManifestReady = false;
  let pendingVoiceText = "";
  let voiceEnabled = true;
  try {
    voiceEnabled = window.localStorage.getItem("guide-voice-enabled") !== "off";
  } catch {
    voiceEnabled = true;
  }

  function updateVoiceButton() {
    if (!voiceButton) return;
    voiceButton.textContent = voiceEnabled ? "声音：开" : "声音：关";
    voiceButton.setAttribute("aria-pressed", String(voiceEnabled));
  }

  function neutralChineseVoice() {
    return (
      voices.find((voice) => /zh[-_]CN/i.test(voice.lang) && /xiaoxiao|yunxi|ting|huihui|yaoyao|natural/i.test(voice.name)) ||
      voices.find((voice) => /zh[-_]CN/i.test(voice.lang)) ||
      voices.find((voice) => /^zh/i.test(voice.lang)) ||
      null
    );
  }

  function speakMessage(text) {
    if (!voiceEnabled || !isOpen || !text) return;
    pendingVoiceText = text;
    guideAudio.pause();
    speech?.cancel();
    if (!voiceManifestReady) {
      voiceManifestPromise.finally(() => {
        if (isOpen && voiceEnabled && pendingVoiceText === text) {
          speakMessage(text);
        }
      });
      return;
    }
    const audioPath = voiceFiles[text];
    if (audioPath) {
      guideAudio.src = audioPath;
      guideAudio.play().then(
        () => {
          speech?.cancel();
          updateVoiceButton();
        },
        () => {
          if (voiceButton) voiceButton.textContent = "点此播放声音";
        },
      );
      return;
    }
    if (!speech) return;
    speech.cancel();
    const utterance = new SpeechSynthesisUtterance(
      String(text).replace(/\s+/g, " ").trim(),
    );
    const voice = neutralChineseVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || "zh-CN";
    utterance.rate = 0.98;
    utterance.pitch = 1.02;
    utterance.volume = 0.88;
    speech.speak(utterance);
  }

  const voiceManifestPromise = fetch("./content/guide-voice.json", {
    cache: "no-store",
  })
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((manifest) => {
      voiceFiles = manifest.files || {};
      voiceManifestReady = true;
    })
    .catch(() => {
      voiceManifestReady = true;
    });

  if (speech) {
    speech.addEventListener?.("voiceschanged", () => {
      voices = speech.getVoices();
    });
  }
  if (voiceButton) {
    if (!speech) voiceButton.hidden = true;
    voiceButton.addEventListener("click", () => {
      if (voiceEnabled && voiceButton.textContent === "点此播放声音") {
        speakMessage(message.textContent);
        return;
      }
      voiceEnabled = !voiceEnabled;
      try {
        window.localStorage.setItem("guide-voice-enabled", voiceEnabled ? "on" : "off");
      } catch {
        // Ignore unavailable browser storage.
      }
      updateVoiceButton();
      if (!voiceEnabled) {
        speech?.cancel();
        guideAudio.pause();
      }
      else speakMessage(message.textContent);
    });
  }
  updateVoiceButton();

  function ensureAvatar3d() {
    if (!avatar3dHost || avatar3dPromise) return avatar3dPromise;
    avatar3dPromise = import("./guide-avatar-3d.js?v=20261212-30")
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

  const openGuide = ({ moveFocus = false } = {}) => {
    isOpen = true;
    root.classList.add("is-open");
    launcher.setAttribute("aria-expanded", "true");
    ensureAvatar3d().then((controller) => controller?.setActive(true));
    if (moveFocus) {
      window.setTimeout(() => {
        tourButton.focus({ preventScroll: true });
      }, 50);
    }
    gesture();
    const repeatedOpen = introPlayed;
    playIntro();
    if (repeatedOpen) {
      setMessage("嗨，又见面啦！今天想先逛球场、书房还是琴房？");
    }
  };

  const closeGuide = ({ restoreFocus = false } = {}) => {
    isOpen = false;
    root.classList.remove("is-open");
    launcher.setAttribute("aria-expanded", "false");
    avatar3dController?.setActive(false);
    speech?.cancel();
    guideAudio.pause();
    if (restoreFocus) {
      window.setTimeout(() => launcher.focus({ preventScroll: true }), 50);
    }
  };

  const setMessage = (text) => {
    message.style.opacity = "0";
    window.setTimeout(
      () => {
        message.textContent = text;
        message.style.opacity = "1";
        speakMessage(text);
      },
      reduceMotionQuery.matches ? 0 : 120,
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
      }, index * (reduceMotionQuery.matches ? 1200 : 3600));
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

  launcher.addEventListener("click", () => {
    window.clearTimeout(autoCollapseTimer);
    openGuide({ moveFocus: true });
  });
  collapse.addEventListener("click", () => closeGuide({ restoreFocus: true }));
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
    if (!isOpen) {
      openGuide();
      autoCollapseTimer = window.setTimeout(
        () => {
          if (isOpen) closeGuide();
        },
        window.innerWidth <= 1200 ? 7200 : 12000,
      );
    }
  }, reduceMotionQuery.matches ? 500 : 1100);

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen) {
      closeGuide({ restoreFocus: true });
    }
  });

  window.addEventListener(
    "pagehide",
    () => {
      sectionObserver.disconnect();
      avatar3dController?.dispose();
      introTimers.forEach((timer) => window.clearTimeout(timer));
      window.clearTimeout(autoCollapseTimer);
      speech?.cancel();
      guideAudio.pause();
      window.cancelAnimationFrame(pointerFrame);
    },
    { once: true },
  );
}
