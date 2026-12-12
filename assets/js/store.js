import {
  compressImages,
  fileToDataUrl,
  validateImage,
} from "./media-utils.js";

const LOCAL_POSTS_KEY = "in-motion-local-posts-v1";
const LOCAL_MESSAGES_KEY = "in-motion-local-messages-v1";
const MAX_LOCAL_IMAGES_BYTES = 3_500_000;

function readLocal(key, fallback = []) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function createId() {
  return crypto.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function normalizeRemotePost(row) {
  const images = Array.isArray(row.image_urls) && row.image_urls.length
    ? row.image_urls.filter(Boolean)
    : row.image_url
      ? [row.image_url]
      : [];
  return {
    id: row.id,
    date: row.created_at,
    category: row.category,
    title: row.title,
    body: row.body,
    image: images[0] || "./media/life/quiet-morning.svg",
    images,
    alt: row.title,
    featured: false,
    authorName: row.author_name || "我",
    source: "cloud",
  };
}

function normalizeLocalPost(item) {
  const images =
    Array.isArray(item.images) && item.images.length
      ? item.images.filter(Boolean)
      : item.image
        ? [item.image]
        : [];
  return {
    ...item,
    image: images[0] || "./media/life/quiet-morning.svg",
    images,
  };
}

function normalizeRemoteMessage(row) {
  return {
    id: row.id,
    name: row.author_name,
    message: row.content,
    created_at: row.created_at,
    source: "cloud",
  };
}

function createLocalStore() {
  const listeners = new Set();

  const emit = () => {
    listeners.forEach((listener) => listener());
  };

  return {
    mode: "local",
    label: "本地演示模式 · 仅保存在当前浏览器",
    isCloud: false,

    async getPosts() {
      return readLocal(LOCAL_POSTS_KEY).map(normalizeLocalPost);
    },

    async addPost({ title, body, category, imageFile, imageFiles }) {
      const sourceFiles =
        Array.isArray(imageFiles) && imageFiles.length
          ? imageFiles
          : imageFile
            ? [imageFile]
            : [];
      sourceFiles.forEach(validateImage);
      const compressedFiles = await compressImages(sourceFiles, {
        maxWidth: 1600,
        maxHeight: 1600,
        quality: 0.76,
      });
      let image = "./media/life/quiet-morning.svg";
      let images = [];
      if (compressedFiles.length) {
        images = await Promise.all(compressedFiles.map(fileToDataUrl));
        const totalLength = images.reduce((sum, item) => sum + item.length, 0);
        if (totalLength > MAX_LOCAL_IMAGES_BYTES) {
          throw new Error("本地演示模式的图片总量过大，请减少图片数量或接入 Supabase。");
        }
        image = images[0];
      }

      const post = {
        id: createId(),
        date: new Date().toISOString(),
        category,
        title,
        body,
        image,
        images,
        alt: title,
        featured: false,
        authorName: "我",
        source: "local",
      };

      try {
        const posts = readLocal(LOCAL_POSTS_KEY);
        writeLocal(LOCAL_POSTS_KEY, [post, ...posts]);
      } catch {
        throw new Error("当前浏览器存储空间不足，请换一张更小的图片。");
      }

      return post;
    },

    async getMessages() {
      return readLocal(LOCAL_MESSAGES_KEY);
    },

    async getPlaceItems() {
      return [];
    },

    async addPlaceItem() {
      throw new Error("请先连接 Supabase 后再使用内容工作室。");
    },

    async updatePlaceItem() {
      throw new Error("请先连接 Supabase 后再使用内容工作室。");
    },

    async deletePlaceItem() {
      throw new Error("请先连接 Supabase 后再使用内容工作室。");
    },

    async isSiteAdmin() {
      return false;
    },

    async addMessage({ name, message }) {
      const item = {
        id: createId(),
        name,
        message,
        created_at: new Date().toISOString(),
        source: "local",
      };
      const messages = readLocal(LOCAL_MESSAGES_KEY);
      writeLocal(LOCAL_MESSAGES_KEY, [item, ...messages].slice(0, 100));
      emit();
      return item;
    },

    async getUser() {
      return null;
    },

    onAuthStateChange() {
      return () => {};
    },

    subscribeMessages() {
      return () => {};
    },

    async signInWithEmail() {
      throw new Error("尚未配置 Supabase，无法发送登录链接。");
    },

    async signOut() {},
  };
}

function createSupabaseStore(config) {
  const client = window.supabase.createClient(config.url, config.anonKey);
  const postsTable = config.tables?.posts || "life_posts";
  const messagesTable = config.tables?.messages || "community_messages";
  const placeItemsTable = config.tables?.placeItems || "place_items";
  const bucket = config.storageBucket || "life-media";
  const messageLimit = Number(config.messageLimit) || 50;
  const signedUrlTtl = 60 * 60;

  async function currentUser() {
    const { data, error } = await client.auth.getUser();
    if (error) return null;
    return data.user ?? null;
  }

  async function signImagePaths(paths) {
    const values = (Array.isArray(paths) ? paths : []).filter(Boolean);
    const signed = await Promise.all(
      values.map(async (path) => {
        if (/^https?:\/\//i.test(path)) return path;
        const { data, error } = await client.storage
          .from(bucket)
          .createSignedUrl(path, signedUrlTtl);
        if (error) throw error;
        return data?.signedUrl || "";
      }),
    );
    return signed.filter(Boolean);
  }

  async function withSignedImages(row) {
    const paths =
      Array.isArray(row.image_urls) && row.image_urls.length
        ? row.image_urls
        : row.image_url
          ? [row.image_url]
          : [];
    if (!paths.length) return row;
    return {
      ...row,
      image_urls: await signImagePaths(paths),
    };
  }

  return {
    mode: "supabase",
    label: "云端已连接 · 邮箱登录后可发布",
    isCloud: true,
    client,

    async getPosts() {
      const { data, error } = await client
        .from(postsTable)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      const rows = await Promise.all((data || []).map(withSignedImages));
      return rows.map(normalizeRemotePost);
    },

    async addPost({ title, body, category, imageFile, imageFiles }) {
      const sourceFiles =
        Array.isArray(imageFiles) && imageFiles.length
          ? imageFiles
          : imageFile
            ? [imageFile]
            : [];
      sourceFiles.forEach(validateImage);
      const user = await currentUser();
      if (!user) throw new Error("请先通过邮箱登录。");

      const compressedFiles = await compressImages(sourceFiles);
      const imagePaths = [];
      const uploadedPaths = [];
      try {
        for (const file of compressedFiles) {
          const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
          const uploadedPath = `${user.id}/${createId()}.${extension}`;
          const { error: uploadError } = await client.storage
            .from(bucket)
            .upload(uploadedPath, file, {
              cacheControl: "3600",
              contentType: file.type,
              upsert: false,
            });
          if (uploadError) throw uploadError;
          imagePaths.push(uploadedPath);
          uploadedPaths.push(uploadedPath);
        }
      } catch (error) {
        if (uploadedPaths.length) {
          await client.storage.from(bucket).remove(uploadedPaths);
        }
        throw error;
      }

      const authorName =
        user.user_metadata?.display_name ||
        user.email?.split("@")[0] ||
        "云端访客";

      const { data, error } = await client
        .from(postsTable)
        .insert({
          user_id: user.id,
          author_name: authorName,
          category,
          title,
          body,
          image_url: imagePaths[0] || null,
          image_urls: imagePaths,
        })
        .select("*")
        .single();

      if (error) {
        if (uploadedPaths.length) {
          await client.storage.from(bucket).remove(uploadedPaths);
        }
        throw error;
      }

      return normalizeRemotePost(await withSignedImages(data));
    },

    async getMessages() {
      const { data, error } = await client
        .from(messagesTable)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(messageLimit);
      if (error) throw error;
      return (data || []).map(normalizeRemoteMessage);
    },

    async getPlaceItems(placeId) {
      let query = client
        .from(placeItemsTable)
        .select("*")
        .eq("place_id", placeId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      const admin = await this.isSiteAdmin();
      if (!admin) query = query.eq("is_published", true);
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },

    async addPlaceItem(item) {
      const user = await currentUser();
      if (!user) throw new Error("请先通过邮箱登录。");
      const { data, error } = await client
        .from(placeItemsTable)
        .insert({
          ...item,
          created_by: user.id,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },

    async updatePlaceItem(id, item) {
      const { data, error } = await client
        .from(placeItemsTable)
        .update({
          ...item,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },

    async deletePlaceItem(id) {
      const { error } = await client
        .from(placeItemsTable)
        .delete()
        .eq("id", id);
      if (error) throw error;
    },

    async isSiteAdmin() {
      const { data, error } = await client.rpc("is_site_admin");
      if (error) return false;
      return data === true;
    },

    async addMessage({ name, message }) {
      const user = await currentUser();
      if (!user) throw new Error("请先通过邮箱登录。");

      const { data, error } = await client
        .from(messagesTable)
        .insert({
          user_id: user.id,
          author_name: name,
          content: message,
        })
        .select("*")
        .single();
      if (error) throw error;
      return normalizeRemoteMessage(data);
    },

    async getUser() {
      return currentUser();
    },

    onAuthStateChange(callback) {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        callback(session?.user ?? null);
      });
      return () => data.subscription.unsubscribe();
    },

    subscribeMessages(callback) {
      const channel = client
        .channel(`public:${messagesTable}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: messagesTable,
          },
          (payload) => callback(normalizeRemoteMessage(payload.new)),
        )
        .subscribe();
      return () => client.removeChannel(channel);
    },

    async signInWithEmail(email, redirectUrl) {
      const { error } = await client.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo:
            redirectUrl || `${location.origin}${location.pathname}#community`,
        },
      });
      if (error) throw error;
    },

    async signOut() {
      const { error } = await client.auth.signOut();
      if (error) throw error;
    },
  };
}

export async function createStore() {
  let config;
  try {
    const response = await fetch("./config/supabase.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    config = await response.json();
  } catch {
    return createLocalStore();
  }

  if (
    !config.url ||
    !config.anonKey ||
    !window.supabase?.createClient
  ) {
    return createLocalStore();
  }

  try {
    return createSupabaseStore(config);
  } catch {
    return createLocalStore();
  }
}
