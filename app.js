const cfg = window.BEARSWIKI_CONFIG;
let articlesIndex = [];
let currentUser = null;

function getToken() {
  return localStorage.getItem("bearswiki_gh_token");
}

function showFlash(msg, type = "success") {
  const box = document.getElementById("flash-box");
  box.innerHTML = `<div class="flash ${type}">${msg}</div>`;
  setTimeout(() => (box.innerHTML = ""), 8000);
}

function slugify(title) {
  return (
    title
      .trim()
      .replace(/\s+/g, "_")
      .replace(/[^\w\u0600-\u06FF\-_]/g, "") || "untitled"
  );
}

function b64EncodeUnicode(str) {
  return btoa(unescape(encodeURIComponent(str)));
}

async function ghApi(path, options = {}) {
  const token = getToken();
  const headers = {
    Accept: "application/vnd.github+json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`https://api.github.com${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub API Error (${res.status})`);
  }
  return res.json();
}

async function handleOAuthCallback() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  if (!code) return;

  try {
    const res = await fetch(`${cfg.oauthWorkerUrl}?code=${encodeURIComponent(code)}`);
    const data = await res.json();
    if (data.access_token) {
      localStorage.setItem("bearswiki_gh_token", data.access_token);
      window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
      showFlash("با موفقیت وارد حساب گیت‌هاب شدید!");
    } else {
      showFlash("خطا در ورود با گیت‌هاب.", "error");
    }
  } catch (e) {
    showFlash("خطا در ارتباط با سرور احراز هویت.", "error");
  }
}

function startLogin() {
  const redirectUri = window.location.origin + window.location.pathname;
  const url = `https://github.com/login/oauth/authorize?client_id=${cfg.clientId}&scope=public_repo&redirect_uri=${encodeURIComponent(redirectUri)}`;
  window.location.href = url;
}

function logout() {
  localStorage.removeItem("bearswiki_gh_token");
  currentUser = null;
  renderUserArea();
  route();
}

async function loadUser() {
  const token = getToken();
  if (!token) return;
  try {
    currentUser = await ghApi("/user");
  } catch {
    localStorage.removeItem("bearswiki_gh_token");
    currentUser = null;
  }
}

function renderUserArea() {
  const area = document.getElementById("user-area");
  const navNew = document.getElementById("nav-new-article");
  const navLogin = document.getElementById("nav-login-hint");

  if (currentUser) {
    area.innerHTML = `
      <span>کاربر: <strong>${currentUser.login}</strong></span>
      <button class="btn btn-secondary" onclick="logout()">خروج</button>
    `;
    navNew.style.display = "list-item";
    navLogin.style.display = "none";
  } else {
    area.innerHTML = `<button id="login-btn" class="btn">ورود با گیت‌هاب</button>`;
    document.getElementById("login-btn").onclick = startLogin;
    navNew.style.display = "none";
    navLogin.style.display = "list-item";
  }
}

async function loadArticlesIndex() {
  const res = await fetch("articles.json?t=" + Date.now());
  articlesIndex = await res.json();
}

async function renderArticle(slug) {
  const view = document.getElementById("app-view");
  const meta = articlesIndex.find((a) => a.slug === slug);

  try {
    const res = await fetch(`articles/${slug}.md?t=${Date.now()}`);
    if (!res.ok) throw new Error("Not found");
    const md = await res.text();
    const html = marked.parse(md);

    view.innerHTML = `
      <div class="article-header">
        <h1>${meta ? meta.title : slug.replace(/_/g, " ")}</h1>
        <div class="article-tabs">
          <a href="#${slug}"><strong>خواندن</strong></a>
          ${currentUser ? `<a href="#__edit__:${slug}">ویرایش</a>` : ""}
        </div>
      </div>
      <div class="article-meta">
        ${meta ? `آخرین به‌روزرسانی: ${meta.updated_at} | توسط: <strong>${meta.author}</strong>` : ""}
      </div>
      <div class="wiki-body">${html}</div>
    `;
  } catch {
    view.innerHTML = `
      <div class="article-header"><h1>مقاله یافت نشد</h1></div>
      <p>صفحه <strong>${slug}</strong> هنوز ساخته نشده است.</p>
      ${currentUser ? `<a class="btn" href="#__new__">ایجاد این مقاله</a>` : ""}
    `;
  }
}

function renderAllPages() {
  const view = document.getElementById("app-view");
  const list = articlesIndex
    .map((a) => `<li><a href="#${a.slug}">${a.title}</a> <span style="color:#54595d;font-size:12px;">(${a.updated_at})</span></li>`)
    .join("");
  view.innerHTML = `
    <div class="article-header"><h1>فهرست تمام مقالات (${articlesIndex.length})</h1></div>
    <ul>${list}</ul>
  `;
}

function renderSearch(q) {
  const view = document.getElementById("app-view");
  const term = q.trim().toLowerCase();
  const matches = articlesIndex.filter((a) => a.title.toLowerCase().includes(term));
  const list = matches.map((a) => `<li><a href="#${a.slug}">${a.title}</a></li>`).join("");
  view.innerHTML = `
    <div class="article-header"><h1>نتایج جستجو برای «${q}»</h1></div>
    ${matches.length ? `<ul>${list}</ul>` : "<p>مقاله‌ای یافت نشد.</p>"}
  `;
}

async function renderEditor(slug = null) {
  if (!currentUser) {
    showFlash("برای ویرایش یا ایجاد مقاله ابتدا با گیت‌هاب وارد شوید.", "error");
    return;
  }

  let title = "";
  let content = "";
  if (slug) {
    const meta = articlesIndex.find((a) => a.slug === slug);
    title = meta ? meta.title : slug;
    const res = await fetch(`articles/${slug}.md?t=${Date.now()}`);
    if (res.ok) content = await res.text();
  }

  const view = document.getElementById("app-view");
  view.innerHTML = `
    <div class="article-header">
      <h1>${slug ? `ویرایش: ${title}` : "ایجاد مقاله جدید"}</h1>
    </div>
    <form id="wiki-form">
      <div class="form-group">
        <label>عنوان مقاله</label>
        <input type="text" id="edit-title" value="${title}" ${slug ? "readonly" : "required"}>
      </div>
      <div class="form-group">
        <label>متن مقاله (Markdown)</label>
        <textarea id="edit-content" required>${content}</textarea>
      </div>
      <button type="submit" class="btn" id="submit-pr-btn">ارسال برای تایید ادمین</button>
      <a href="#${slug || "Main_Page"}" class="btn btn-secondary" style="text-decoration:none;">انصراف</a>
    </form>
  `;

  document.getElementById("wiki-form").onsubmit = async (e) => {
    e.preventDefault();
    const btn = document.getElementById("submit-pr-btn");
    btn.disabled = true;
    btn.textContent = "در حال ارسال...";

    try {
      const newTitle = document.getElementById("edit-title").value.trim();
      const newContent = document.getElementById("edit-content").value;
      const targetSlug = slug || slugify(newTitle);
      await submitWikiPullRequest(targetSlug, newTitle, newContent, Boolean(slug));
      showFlash("درخواست شما با موفقیت ثبت شد! پس از تایید ادمین روی سایت منتشر می‌شود.");
      window.location.hash = `#${slug || "Main_Page"}`;
    } catch (err) {
      showFlash("خطا در ارسال: " + err.message, "error");
      btn.disabled = false;
      btn.textContent = "ارسال برای تایید ادمین";
    }
  };
}

async function submitWikiPullRequest(slug, title, content, isEdit) {
  const { owner, repo, branch } = cfg;
  const refData = await ghApi(`/repos/${owner}/${repo}/git/ref/heads/${branch}`);
  const baseSha = refData.object.sha;

  const newBranch = `wiki-${slug}-${Date.now()}`;
  await ghApi(`/repos/${owner}/${repo}/git/refs`, {
    method: "POST",
    body: JSON.stringify({ ref: `refs/heads/${newBranch}`, sha: baseSha }),
  });

  // Update or create markdown file
  let existingFileSha = null;
  try {
    const fileData = await ghApi(`/repos/${owner}/${repo}/contents/articles/${slug}.md?ref=${newBranch}`);
    existingFileSha = fileData.sha;
  } catch {}

  await ghApi(`/repos/${owner}/${repo}/contents/articles/${slug}.md`, {
    method: "PUT",
    body: JSON.stringify({
      message: `${isEdit ? "Update" : "Create"} article: ${title}`,
      content: b64EncodeUnicode(content),
      branch: newBranch,
      ...(existingFileSha ? { sha: existingFileSha } : {}),
    }),
  });

  // Update articles.json
  const indexData = await ghApi(`/repos/${owner}/${repo}/contents/articles.json?ref=${newBranch}`);
  const today = new Date().toISOString().slice(0, 10);
  const updatedIndex = [...articlesIndex];
  const idx = updatedIndex.findIndex((a) => a.slug === slug);
  const entry = { slug, title, updated_at: today, author: currentUser.login };
  if (idx >= 0) updatedIndex[idx] = entry;
  else updatedIndex.push(entry);

  await ghApi(`/repos/${owner}/${repo}/contents/articles.json`, {
    method: "PUT",
    body: JSON.stringify({
      message: `Update index for ${title}`,
      content: b64EncodeUnicode(JSON.stringify(updatedIndex, null, 2)),
      branch: newBranch,
      sha: indexData.sha,
    }),
  });

  // Open Pull Request
  await ghApi(`/repos/${owner}/${repo}/pulls`, {
    method: "POST",
    body: JSON.stringify({
      title: `${isEdit ? "ویرایش" : "مقاله جدید"}: ${title}`,
      head: newBranch,
      base: branch,
      body: `ارسال شده توسط **${currentUser.login}** از طریق BearsWiki.`,
    }),
  });
}

function route() {
  const hash = decodeURIComponent(window.location.hash.slice(1)) || "Main_Page";
  if (hash === "__pages__") return renderAllPages();
  if (hash === "__new__") return renderEditor(null);
  if (hash.startsWith("__edit__:")) return renderEditor(hash.replace("__edit__:", ""));
  if (hash.startsWith("__search__:")) return renderSearch(hash.replace("__search__:", ""));
  return renderArticle(hash);
}

async function init() {
  await handleOAuthCallback();
  await loadUser();
  await loadArticlesIndex();
  renderUserArea();

  document.getElementById("sidebar-login-btn").onclick = (e) => {
    e.preventDefault();
    startLogin();
  };
  document.getElementById("random-link").onclick = (e) => {
    e.preventDefault();
    if (articlesIndex.length) {
      const rnd = articlesIndex[Math.floor(Math.random() * articlesIndex.length)];
      window.location.hash = `#${rnd.slug}`;
    }
  };
  document.getElementById("search-form").onsubmit = (e) => {
    e.preventDefault();
    const q = document.getElementById("search-input").value.trim();
    if (q) window.location.hash = `#__search__:${q}`;
  };

  window.addEventListener("hashchange", route);
  route();
}

init();
