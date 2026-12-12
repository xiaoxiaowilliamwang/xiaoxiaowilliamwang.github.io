(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHTML = (str) =>
    String(str).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  const safe = (str) => escapeHTML(str ?? "");
  const symbols = {
    star: '<svg class="ui-symbol ui-star" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path d="M50 9V91M9 50H91M21 21L79 79M79 21L21 79"/></svg>',
    out: '<svg class="ui-symbol ui-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M8 6h10v10"/></svg>',
    right:
      '<svg class="ui-symbol ui-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
    up: '<svg class="ui-symbol ui-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20V4m-6 6 6-6 6 6"/></svg>',
  };
  const langFromStorage = () => {
    try {
      return localStorage.getItem("william-lang-v3") === "en" ? "en" : "zh";
    } catch {
      return "zh";
    }
  };
  let lang = langFromStorage(),
    openId = null,
    menuOpen = false;
  const icons = {
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10"/></svg>',
    globe:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 4-5 14 0 18M12 3c5 4 5 14 0 18"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16m-6-6 6 6 6-6"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>',
    menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  };
  const navItems = [
    "projects",
    "competitions",
    "about",
    "experience",
    "research",
    "blog",
    "life",
    "contact",
  ];
  const eyebrow = (text, light = false) =>
    `<div class="eyebrow ${light ? "eyebrow-light" : ""}"><span class="spark">${symbols.star}</span>${safe(text)}</div>`;
  const cn = (zh, en) => (lang === "zh" ? zh : en);
  const github = "https://github.com/xiaoxiaowilliamwang";
  const paths = {
    about: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a8 6 0 0 1 16 0v1",
    experience:
      "M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12q10 4 20 0M12 13v3",
    research: "M8 3h8m-6 0v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15q2-2 5 0t5 0",
    blog: "M20 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h6M9 15l1-4 9-9 3 3-9 9-4 1Zm8-11 3 3",
    life: "M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm12 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    contact: "M21 3 3 10l8 3 3 8 7-18ZM11 13 21 3",
    github:
      "M9 22v-3q0-2 .8-2.5C5 16 2.5 14 2.5 9.5q0-2 1.7-3.8Q3.5 4 4.4 2q1.7 0 4 1.6a14 14 0 0 1 7.2 0Q18 2 19.6 2q.9 2 .2 3.7 1.7 1.8 1.7 3.8 0 6.5-7.3 7 .8.5.8 2.5v3M9 19q-4 1-5-1.5L2 16",
  };
  const glyph = (name) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
  function orbit() {
    return `<div class="orbit">
      <svg class="sky" viewBox="0 0 500 360" fill="none" aria-hidden="true">
        <defs>
          <pattern id="dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.25" fill="#639add" opacity=".3"/></pattern>
          <path id="glint" d="M0-14Q1-1 12 0 1 1 0 14-1 1-12 0-1-1 0-14Z"/>
        </defs>
        <ellipse cx="256" cy="183" rx="218" ry="140" fill="url(#dots)"/>
        <g stroke="#73a8e5" stroke-width="1.2">
          <circle cx="250" cy="180" r="158" stroke-dasharray="3 6"/>
          <ellipse cx="250" cy="180" rx="226" ry="78" transform="rotate(-20 250 180)" opacity=".9"/>
          <circle cx="250" cy="180" r="143" stroke="#accdf4" opacity=".65"/>
        </g>
        <g fill="#428aec"><use href="#glint" transform="translate(95 85) scale(1.3)"/><use href="#glint" transform="translate(116 64) scale(.65)"/><use href="#glint" transform="translate(419 240) scale(.75)"/></g>
        <g fill="#ffa852"><use href="#glint" transform="translate(376 294) scale(1.15)"/><circle cx="53" cy="207" r="5"/></g>
        <g fill="#4493f4"><circle cx="459" cy="144" r="6"/><circle cx="459" cy="144" r="13" opacity=".12"/><circle cx="165" cy="311" r="5"/></g>
        <path d="M316 97Q363 38 385 68C400 93 350 94 376 64L400 45" stroke="#4183d8" stroke-dasharray="4 5" stroke-width="2"/>
        <g class="plane" stroke="#305da7" stroke-linejoin="round" stroke-width="2.5">
          <path d="m386 32 73-15-43 56-3-24Z" fill="#fff"/>
          <path d="m415 72-9-30 53-25-39 33Z" fill="#93c6ff"/><path d="m415 72 13-16-8-6Z" fill="#347aed"/>
        </g>
        <g transform="translate(92 272) rotate(-23)" stroke="#315ea5" stroke-width="2.3">
          <circle r="24" fill="#9dccff"/><path d="M-20-11Q5-21 18-15M-20 13Q4 6 21 10" stroke="white" opacity=".8"/>
          <path d="M-23-5C-94 3 2 25 46 5Q56-1 23-5L24 0C48 7-49 10-24 0Z" fill="#fff"/>
        </g>
      </svg>
      <div class="portrait"><img class="hero-portrait" src="assets/images/william.jpg" alt="${cn("王籽阳手持电话的照片", "William Wang with a telephone")}" fetchpriority="high"></div>
    </div>`;
  }
  function landing() {
    const links = [
      ["about", "关于我", "About"],
      ["experience", "实习创业", "Experience"],
      ["research", "科研探索", "Research"],
      ["blog", "技术博客", "Blog"],
      ["life", "生活随记", "Life"],
      ["contact", "联系我", "Contact"],
    ];
    return `<section class="landing" id="home"><div class="wrap">
      <div class="intro-grid">
        <div class="intro-text">
          <div class="where"><i></i>${cn("上海交通大学", "Shanghai Jiao Tong University")}<span> / </span>${cn("机械与动力工程学院", "Mechanical Engineering")}</div>
          <h1>${cn("你好，我是", "Hi, I’m ")}<strong>${cn("王籽阳", "William")}<svg viewBox="0 0 210 15" preserveAspectRatio="none" aria-hidden="true"><path d="M3 12Q89 -1 206 7M71 12Q154 5 194 10"/></svg></strong><span>.</span></h1>
          <p>${cn("从信息学竞赛到医学，再到机械工程。<br>我写算法、做 AI 产品、造机器人，也用镜头记录生活。", "From competitive programming to medicine to engineering.<br>I build AI products and robots, and carry a camera along the way.")}</p>
          <div class="now"><button data-project="fbti"><span></span>${cn("正在做", "Building")} <b>${cn("FBTI 交我吃", "FBTI")}</b> ${icons.arrow}</button>
          <a href="${github}" aria-label="GitHub" target="_blank" rel="noopener noreferrer">${glyph("github")}</a><a href="mailto:${SITE.email}" aria-label="${cn("发邮件", "Send mail")}">${icons.mail}</a></div>
        </div>
        ${orbit()}
      </div>
      <nav class="directory" aria-label="${cn("探索我的主页", "Explore my portfolio")}">
        <a class="portal work" href="#projects"><div><small>PROJECTS</small><h2>${cn("我的作品", "Projects")} ${icons.out}</h2><p>${cn(`交我吃、HBTI 等 ${SITE.projectData.length} 个项目`, "FBTI, HBTI & four more projects")}</p></div><img src="assets/images/projects.svg" alt=""></a>
        <a class="portal prizes" href="#competitions"><div><small>AWARDS</small><h2>${cn("竞赛荣誉", "Awards")} ${icons.out}</h2><p>${cn("AI for Health 一等奖 · CCPC 银牌", "AI for Health winner · CCPC silver")}</p></div><img src="assets/images/awards.svg" alt=""></a>
        ${links.map(([key, zh, en]) => `<a class="tile" href="#${key}">${glyph(key)}${cn(zh, en)}</a>`).join("")}
      </nav>
    </div></section>`;
  }
  function art(project) {
    switch (project.art) {
      case "fbti":
        return `<div class="art-bg art-fbti"><div class="visual-grid"></div><span class="art-mini">FBTI · CAMPUS DINING</span><strong class="fbti-type">WHAT'S FOR<br>DINNER<span>?</span></strong><span class="food f1">🍜</span><span class="food f2">🥑</span><span class="food f3">🍣</span><div class="art-bottom">FOLLOW YOUR APPETITE <span>${symbols.star}</span></div></div>`;
      case "summary":
        return `<div class="art-bg art-summary"><div class="paper-shadow"></div><div class="grade-sheet"><div class="grade-top">SUMMARY PILOT <span>AI · ENGLISH</span></div><b>Your writing,<br>made clearer.</b><div class="p-line l1"></div><div class="p-line l2"></div><div class="p-line l3"></div><div class="feedback-dot">${symbols.star}</div><div class="feed-panel">${symbols.out} &nbsp; Thoughtful feedback</div></div><div class="score-chip">GOOD IDEA! <span>✦</span></div></div>`;
      case "hbti":
        return `<div class="art-bg art-hbti"><div class="visual-grid"></div><div class="hbti-top">HELLO, HUMAN.</div><strong class="hbti-big">HBTI<span>${symbols.star}</span></strong><div class="hbti-small">FIND YOUR HOSPITAL PERSONA</div><div class="hbti-chip hc1">✺ Curious</div><div class="hbti-chip hc2">♥ Caring</div></div>`;
      case "nbati":
        return `<div class="art-bg art-nbati"><div class="nbati-ring n1"></div><div class="nbati-ring n2"></div><strong>NBATI<span>${symbols.star}</span></strong><p>JUST FOR FUN.<br>SERIOUSLY.</p><div class="nbati-sticker"><b>10K+</b><small>EARLY VIEWS</small></div></div>`;
      case "star":
        return `<div class="art-bg art-star"><div class="star-orbit"></div><div class="star-symbol">${symbols.star}</div><div class="star-copy"><small>TECHNOLOGY × MEDICINE</small><strong>CONNECTING<br>THE DOTS.</strong><span>CLINICAL QUESTIONS · COMPUTING</span></div></div>`;
      case "robot":
        return `<div class="art-bg art-robot"><div class="visual-grid"></div><div class="robot-top">ROBOCUP / SRC</div><svg class="robot-sketch" viewBox="0 0 320 220" fill="none" aria-hidden="true"><g stroke="#a4d5ff" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M100 168h117l19 23H82l18-23Z"/><path d="M118 168v-45h83v45M130 123V96h58v27M149 96V65h20v31M159 65V40M148 40h22"/><path d="m119 135-26 21m107-21 26 21M136 141h46" stroke-dasharray="4 7"/><circle cx="111" cy="193" r="16"/><circle cx="208" cy="193" r="16"/></g><g stroke="#658eb5" stroke-width="1" stroke-dasharray="4 7"><path d="M49 30h225M49 207h225M51 22v191M270 22v191"/><circle cx="160" cy="124" r="88"/></g><circle cx="160" cy="40" r="5" fill="#d6f1ff"/></svg><div class="robot-foot">BUILD ${symbols.right} CODE ${symbols.right} DEBUG ${symbols.right} REPEAT</div></div>`;
      default:
        return "";
    }
  }
  function projectCard(p, t) {
    const d = p[lang];
    return `<article class="showcase">
      <button type="button" class="cover" data-project="${p.id}" aria-label="${safe(d.title)} · ${safe(t.detail)}"><span aria-hidden="true" class="art-frame">${art(p)}</span></button>
      <div class="summary"><small>${safe(d.category)}</small><h3>${safe(d.title)}</h3>
      <p>${safe(p.id === "nbati" ? d.description : d.intro)}</p>
      <div>${p.link ? `<a href="${p.latestLink || p.link}" rel="noopener noreferrer" target="_blank">${p.latestLink ? t.visitLatest : t.visit} ${icons.out}</a>` : ""}
      <a href="#project/${p.id}" data-project="${p.id}">${t.detail} ${icons.arrow}</a></div></div>
    </article>`;
  }
  let category = "honors";
  function distinctions() {
    const highlights = [
      ["AI for Health", cn("创意挑战 · 一等奖", "Challenge · First prize")],
      [cn("CCPC 上海市赛", "CCPC Shanghai"), cn("算法竞赛 · 银牌", "Programming · Silver")],
      [cn("CCPC 长春站", "CCPC Changchun"), cn("算法竞赛 · 铜牌", "Regional · Bronze")],
      [cn("青年 AI 创业者训练营", "Youth AI Camp"), cn("产品创新 · 冠军", "Product · Champion")],
    ];
    const groups = [
      ["honors", cn("全部荣誉", "All honors")],
      ...Object.entries(awardCategories).map(([k, v]) => [k, v[lang]]),
    ];
    return `<div class="honors">${highlights.map(([title, result], i) => `<article><span aria-hidden="true">${symbols.star}</span><h3>${title}</h3><p>${result}</p></article>`).join("")}</div>
     <div class="categories" role="group" aria-label="${cn("按类别筛选", "Filter by category")}">${groups.map(([k, v]) => `<button type="button" data-filter="${k}" aria-pressed="${k === category}">${v}</button>`).join("")}</div>`;
  }
  function applyFilter() {
    document
      .querySelectorAll("[data-filter]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === category)));
    document.querySelectorAll(".award-row").forEach((row) => {
      row.hidden =
        category === "honors"
          ? row.dataset.category === "participation"
          : row.dataset.category !== category;
    });
  }
  let trigger = null;
  function syncProject() {
    const id = location.hash.match(/^#project\/([a-z]+)$/)?.[1];
    if (SITE.projectData.some((p) => p.id === id)) {
      if (!trigger) $("#projects").scrollIntoView({ behavior: "instant" });
      openProject(id);
      return;
    }
    if (!openId) return;
    openId = null;
    document.body.classList.remove("modal-open");
    $("#modal-mount").innerHTML = "";
    document.querySelectorAll("header, main, footer").forEach((el) => (el.inert = false));
    trigger?.focus({ preventScroll: true });
    trigger = null;
  }
  function closeModal() {
    if (history.state?.portfolioModal) history.back();
    else {
      history.replaceState(null, "", "#projects");
      syncProject();
      $("#projects").scrollIntoView({ behavior: "instant" });
    }
  }
  function closeMenu() {
    menuOpen = false;
    $(".main-nav").classList.remove("open");
    $("#menu-toggle").setAttribute("aria-expanded", "false");
  }
  const awardCategories = {
    algorithms: { en: "Programming", zh: "算法竞赛" },
    math: { en: "Mathematics", zh: "数学竞赛" },
    robotics: { en: "Robotics", zh: "机器人" },
    products: { en: "Innovation", zh: "创新创业" },
    participation: { en: "Tech Activity", zh: "技术活动" },
  };
  function awardTimeline() {
    const result = [];
    let seq = 0;
    for (const [key, rows] of Object.entries(SITE.awards)) {
      for (const item of rows) {
        const date = String(item.year).match(/^(\d{4})(?:[.-](\d{1,2}))?$/);
        // Year-only entries follow the dated entries in the same year.
        const sortDate = Number(date?.[1] || 0) * 100 + Number(date?.[2] || 0);
        result.push({ key, item, seq: seq++, sortDate });
      }
    }
    return result.sort((a, b) => b.sortDate - a.sortDate || a.seq - b.seq);
  }
  /* Medal emojis for prizes; certificate emoji for top-5% and second-round selection.
     Participation stays text-only. Champion is reserved for the entrepreneurship camp. */
  function awardEmoji(item, key) {
    if (key === "participation") return "";
    const r = (item.enResult || "").toLowerCase();
    if (r.includes("champion")) return "🏆";
    if (r.includes("gold medal") || r.includes("first prize")) return "🥇";
    if (r.includes("silver medal") || r.includes("second prize")) return "🥈";
    if (
      r.includes("bronze medal") ||
      r.includes("third prize") ||
      r.includes("third place") ||
      r.includes("3rd place")
    )
      return "🥉";
    if (r.includes("top 5%") || r.includes("second-round selection")) return "📜";
    return "";
  }
  function awardTimelineMarkup() {
    return awardTimeline()
      .map(({ key, item }) => {
        const category = item.en.startsWith("CSP-S")
          ? lang === "zh"
            ? "能力认证"
            : "Certification"
          : awardCategories[key][lang];
        const result =
          key === "participation"
            ? lang === "zh"
              ? "参与"
              : "Participated"
            : lang === "zh"
              ? item.zhResult
              : item.enResult;
        const emoji = awardEmoji(item, key);
        const participation = key === "participation";
        return `<div class="award-row" data-category="${key}" data-year="${safe(item.year)}">
      <span class="award-year">${safe(item.year)}</span>
      <div class="award-details"><span class="award-name">${safe(item[lang])}</span><span class="award-category">${safe(category)}</span><span class="award-result ${participation ? "award-participated" : "award-distinction"}"><span class="award-dash">—</span> <strong>${safe(result)}</strong>${emoji ? ` <span class="award-emoji" aria-hidden="true">${emoji}</span>` : ""}</span></div>
    </div>`;
      })
      .join("");
  }
  function lifeThemeMarkup(theme) {
    const drawings = {
      sports:
        '<circle cx="28" cy="28" r="21"/><path d="M7 28h42M28 7v42M13 13c16 5 25 14 30 30M43 13C27 18 18 27 13 43"/>',
      people:
        '<circle cx="20" cy="18" r="7"/><path d="M6 43v-5c0-7 6-11 14-11s14 4 14 11v5M36 12a7 7 0 0 1 0 14M40 30c6 1 10 5 10 11v2M34 4h17v13l-6-4h-5"/>',
      travel:
        '<circle cx="28" cy="28" r="20"/><ellipse cx="28" cy="28" rx="9" ry="20"/><path d="M8 28h40M12 17h32M12 39h32M45 5l6 6m0-6-6 6"/>',
      music:
        '<path d="M16 39V14l24-5v25M16 21l24-5"/><ellipse cx="11" cy="40" rx="6" ry="5"/><ellipse cx="35" cy="35" rx="6" ry="5"/><path d="m43 43 3 3 7-9M8 6v6M5 9h6"/>',
    };
    return `<article class="life-theme life-theme-${safe(theme.icon)}"><div class="life-theme-top"><span class="life-theme-label">${safe(theme.label)}</span><span class="life-theme-icon" aria-hidden="true"><svg viewBox="0 0 56 56" focusable="false">${drawings[theme.icon] || ""}</svg></span></div><h3>${safe(theme.title)}</h3><p>${safe(theme.description)}</p></article>`;
  }
  function blogNoteArt(id) {
    if (id === "network-flow")
      return `<svg viewBox="0 0 440 120" fill="none"><g stroke="#8bbce0" stroke-width="2"><path d="M69 60L165 29L275 29L371 60M69 60L165 91L275 91L371 60M165 29L275 91"/><path d="m113 40 9 2-6 7m96-24 7 4-7 4m107 6 6 7-9 1m-99 39 7 4-7 4m110-23 9 1-6 7" stroke-linecap="round" stroke-linejoin="round"/></g><g fill="#c6e5fa" stroke="#6fa9d5" stroke-width="2"><circle cx="69" cy="60" r="15"/><circle cx="165" cy="29" r="12"/><circle cx="165" cy="91" r="12"/><circle cx="275" cy="29" r="12"/><circle cx="275" cy="91" r="12"/><circle cx="371" cy="60" r="15"/></g><g fill="#397bac" font-size="10" font-family="monospace" text-anchor="middle"><text x="69" y="64">S</text><text x="371" y="64">T</text></g></svg>`;
    return `<svg viewBox="0 0 440 120" fill="none"><g stroke="#96bfdd" stroke-width="1.5"><rect x="35" y="35" width="110" height="42" rx="5" fill="#d5ebfb"/><rect x="165" y="35" width="110" height="42" rx="5" fill="#b7daf4"/><rect x="295" y="35" width="110" height="42" rx="5" fill="#d5ebfb"/><path d="M62 36v40m28-40v40m28-40v40m74-40v40m28-40v40m28-40v40m74-40v40m28-40v40m28-40v40" stroke="#f5fbff"/><path d="M35 87v7h110v-7m20 0v7h110v-7m20 0v7h110v-7" stroke-linecap="round"/></g><path d="M74 24h278" stroke="#70a9d5" stroke-width="2" stroke-dasharray="4 7"/><g fill="#6a9bba" font-size="8" font-family="monospace" text-anchor="middle"><text x="90" y="110">01 / BLOCK</text><text x="220" y="110">02 / BLOCK</text><text x="350" y="110">03 / BLOCK</text></g></svg>`;
  }
  function blogNotesMarkup(t) {
    return SITE.blogNotes
      .map((note) => {
        const d = note[lang];
        return `<article class="blog-feature blog-note" data-blog-note="${note.id}"><div class="blog-feature-art" aria-hidden="true">${blogNoteArt(note.id)}</div><div class="blog-feature-content"><div class="blog-feature-label"><span>${symbols.star}</span> ${safe(d.label)}</div><h3>${safe(d.title)}</h3>${d.original ? `<div class="blog-original">${safe(d.original)}</div>` : ""}<p>${safe(d.description)}</p><div class="blog-feature-foot"><span>${safe(d.remark)}</span><a href="${note.url}" target="_blank" rel="noopener noreferrer" aria-label="${safe(t.read)}: ${safe(d.title)}">${safe(t.read)} ${symbols.out}</a></div></div></article>`;
      })
      .join("");
  }
  const sectionTitle = (section) => (section.titleLines || [section.title]).map(safe).join("<br>");
  function render() {
    const t = SITE.languages[lang];
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title =
      lang === "zh" ? "王籽阳 · William Wang — 个人主页" : "William Wang · 王籽阳 — Personal Website";
    $("#app").innerHTML =
      `<div id="top"></div><header class="site-header"><div class="wrap header-layout"><a href="#top" class="brand"><img class="brand-icon" src="assets/images/ww-logo-07.svg" alt="William Wang WW logo" width="46" height="46"><span class="brand-name">William Wang</span></a><nav class="main-nav ${menuOpen ? "open" : ""}" aria-label="Main navigation">${navItems.map((k) => `<a href="#${k}" data-nav="${k}">${safe(t.nav[k])}</a>`).join("")}</nav><div class="header-actions"><button class="language-toggle" type="button" id="lang-toggle" aria-label="${lang === "zh" ? "Switch to English" : "切换中文"}">${icons.globe}<span>${lang === "zh" ? "EN" : "中文"}</span></button><a class="header-email" href="mailto:${SITE.email}" aria-label="Email William">${icons.mail}</a><button class="menu-button" id="menu-toggle" type="button" aria-label="Menu" aria-expanded="${menuOpen}">${icons.menu}</button></div></div></header>
  <main>
    ${landing()}
    <section class="about section" id="about"><div class="wrap about-grid"><div>${eyebrow(t.about.eyebrow)}<h2 class="section-title">${safe(t.about.title1)}<br><em>${safe(t.about.title2)}</em></h2><div class="about-paragraphs">${t.about.paragraphs.map((x) => `<p>${safe(x)}</p>`).join("")}</div><div class="tag-cloud">${t.about.tags.map((x) => `<span>${safe(x)}</span>`).join("")}</div></div><div class="about-aside"><div class="education-card"><img class="education-emblem" src="assets/images/sjtu-emblem.png" alt="${lang === "zh" ? "上海交通大学校徽" : "Shanghai Jiao Tong University emblem"}" width="2047" height="2048" loading="lazy" decoding="async"><div class="education-caption">EDUCATION / 2026</div><h3>${safe(t.about.school)}</h3><p>${safe(t.about.schoolSub)}</p><div class="education-prior">${safe(t.about.before)}</div><div class="education-brand">SJTU <span>${symbols.out}</span></div></div><div class="quote-card"><span>${safe(t.about.mottoLabel)}</span><p>“${safe(t.about.motto)}”</p><div>∿∿∿∿∿</div></div></div></div></section>
    <section class="projects section" id="projects"><div class="wrap"><div class="section-header"><div>${eyebrow(t.projects.eyebrow)}<h2 class="section-title">${safe(t.projects.title)}<span class="title-dot">.</span></h2></div><p>${safe(t.projects.desc)}</p></div><div class="showreel">${SITE.projectData.map((p) => projectCard(p, t.projects)).join("")}</div></div></section>
    <section class="competitions section" id="competitions"><div class="wrap"><div class="section-header compact"><div>${eyebrow(t.competitions.eyebrow)}<h2 class="section-title">${sectionTitle(t.competitions)}<span class="title-dot">.</span></h2></div>${t.competitions.desc ? `<p>${safe(t.competitions.desc)}</p>` : ""}</div>${distinctions()}<div class="awards-grid timeline-list">${awardTimelineMarkup()}</div></div></section>
    <section class="experience section" id="experience"><div class="wrap experience-layout"><div class="experience-lead">${eyebrow(t.experience.eyebrow)}<h2 class="section-title">${sectionTitle(t.experience)}<span class="title-dot">.</span></h2><p>${safe(t.experience.desc)}</p><div class="experience-sketch">∿<span>${symbols.out}</span></div></div><div class="experience-list">${t.experience.items.map((x, i) => `<article class="experience-item"><div class="experience-meta"><div class="experience-number">0${i + 1} / WORK</div>${x.date ? `<time class="experience-date" datetime="${safe(x.date)}">${safe(x.date.replace("-", "."))}</time>` : ""}</div><div class="experience-heading"><h3>${safe(x.title)}</h3>${x.logo ? `<img class="experience-logo" src="${safe(x.logo)}" alt="${safe(x.logoAlt || x.title)}" width="662" height="312" loading="lazy" decoding="async">` : ""}</div><strong>${safe(x.role)}</strong><p>${safe(x.desc)}</p><div class="experience-tag">${safe(x.tag)} ${icons.out}</div></article>`).join("")}</div></div></section>
    <section class="research section" id="research"><div class="wrap research-grid"><div class="research-lead">${eyebrow(t.research.eyebrow, true)}<h2 class="section-title">${safe(t.research.title1)}<br><em>${safe(t.research.title2)}</em></h2><p>${safe(t.research.desc)}</p><div class="research-orbit">${symbols.star}</div></div><div class="research-list">${t.research.items.map((x) => `<article class="research-topic"><div class="research-top"><span>${safe(x.no)} / FOCUS</span><span>${symbols.out}</span></div><h3>${safe(x.title)}</h3><p>${safe(x.desc)}</p></article>`).join("")}<div class="research-disclaimer">${symbols.star} ${safe(t.research.note)}</div></div></div></section>
    <section class="blog section" id="blog"><div class="wrap blog-layout"><div class="blog-intro">${eyebrow(t.blog.eyebrow)}<h2 class="section-title">${sectionTitle(t.blog)}<span class="title-dot">.</span></h2><p class="blog-desc">${safe(t.blog.desc)}</p><a class="blog-cta" href="${SITE.blogUrl}" target="_blank" rel="noopener noreferrer">${safe(t.blog.blogAction)} <span aria-hidden="true">${symbols.out}</span></a></div><div class="blog-notes"><article class="blog-feature blog-note"><div class="blog-feature-art" aria-hidden="true"><svg viewBox="0 0 440 155" fill="none"><path d="M26 113L108 36L203 94L298 27L402 92" stroke="#7cbae8" stroke-width="2" stroke-dasharray="8 10"/><path d="M108 36L298 27M203 94L402 92" stroke="#a9cee9" stroke-width="1.5" opacity=".8"/><circle cx="26" cy="113" r="10" fill="#d4eafa" stroke="#70a9d9" stroke-width="2"/><circle cx="108" cy="36" r="13" fill="#a7d4f3" stroke="#5d9ccc" stroke-width="2"/><circle cx="203" cy="94" r="12" fill="#ebf7ff" stroke="#70a9d9" stroke-width="2"/><circle cx="298" cy="27" r="15" fill="#bcdff8" stroke="#5d9ccc" stroke-width="2"/><circle cx="402" cy="92" r="10" fill="#d4eafa" stroke="#70a9d9" stroke-width="2"/><text x="108" y="17" fill="#397bac" font-size="9" font-family="monospace" text-anchor="middle">DFS</text><text x="298" y="60" fill="#397bac" font-size="9" font-family="monospace" text-anchor="middle">LOW</text></svg></div><div class="blog-feature-content"><div class="blog-feature-label"><span>${symbols.star}</span> ${safe(t.blog.featuredLabel)}</div><h3>${safe(t.blog.featuredTitle)}</h3>${t.blog.featuredOriginal ? `<div class="blog-original">${safe(t.blog.featuredOriginal)}</div>` : ""}<p>${safe(t.blog.featuredDesc)}</p><div class="blog-feature-foot"><span>${safe(t.blog.remark)}</span><a href="${SITE.featuredArticleUrl}" target="_blank" rel="noopener noreferrer">${safe(t.blog.read)} ${symbols.out}</a></div></div></article>${blogNotesMarkup(t.blog)}</div></div></section>
    <section class="life section" id="life"><div class="wrap"><div class="life-overview"><div>${eyebrow(t.life.eyebrow)}<h2 class="section-title">${sectionTitle(t.life)}</h2></div><p class="life-overview-note">${safe(t.life.quote)}</p></div><div class="life-themes">${t.life.themes.map(lifeThemeMarkup).join("")}</div></div></section>
    <section class="contact section" id="contact"><div class="wrap contact-grid"><div>${eyebrow(t.contact.eyebrow, true)}<h2>${safe(t.contact.title1)}<br><em>${safe(t.contact.title2)}</em></h2><p>${safe(t.contact.desc)}</p><div class="contact-buttons"><a class="btn btn-glass" href="${github}" target="_blank" rel="noopener noreferrer">GitHub ${icons.out}</a><a class="btn btn-accent" href="mailto:${SITE.email}">${safe(t.contact.write)} ${icons.out}</a><button class="btn btn-glass" type="button" id="copy-email">${safe(t.contact.copy)} ${icons.copy}</button></div></div><div class="contact-side"><div class="contact-flower">${symbols.star}</div><a href="mailto:${SITE.email}">${SITE.email} ${icons.out}</a><span>CONNECT / COLLABORATE / CREATE</span></div></div></section>
  </main><footer class="footer"><div class="wrap footer-content"><a href="#top" class="footer-logo" aria-label="William Wang — back to top"><img src="assets/images/ww-logo-07.svg" alt="William Wang WW logo" width="46" height="46" loading="lazy"></a><span>© 2026 William Wang · ${safe(t.contact.footer)}</span><a href="#top">${safe(t.contact.back)} ${symbols.up}</a></div></footer><div id="modal-mount"></div>`;
    wire();
    if (openId) openProject(openId);
  }
  function wire() {
    $("#lang-toggle").addEventListener("click", () => {
      lang = lang === "zh" ? "en" : "zh";
      try {
        localStorage.setItem("william-lang-v3", lang);
      } catch {}
      menuOpen = false;
      const current = [...document.querySelectorAll("main section[id]")]
        .filter((el) => el.getBoundingClientRect().top < window.innerHeight * 0.36)
        .pop();
      render();
      if (current && current.id !== "home")
        document.getElementById(current.id).scrollIntoView({ behavior: "instant" });
      $("#lang-toggle").focus({ preventScroll: true });
    });
    $("#menu-toggle").addEventListener("click", () => {
      menuOpen = !menuOpen;
      $(".main-nav").classList.toggle("open", menuOpen);
      $("#menu-toggle").setAttribute("aria-expanded", String(menuOpen));
    });
    document.querySelectorAll("[data-nav]").forEach((a) => a.addEventListener("click", closeMenu));
    document.querySelectorAll("[data-filter]").forEach((b) =>
      b.addEventListener("click", () => {
        category = b.dataset.filter;
        applyFilter();
      }),
    );
    applyFilter();
    document.querySelectorAll("[data-project]").forEach((b) =>
      b.addEventListener("click", (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        trigger = b;
        history.pushState({ portfolioModal: true }, "", "#project/" + b.dataset.project);
        syncProject();
      }),
    );
    $("#copy-email").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(SITE.email);
        const b = $("#copy-email");
        b.innerHTML = `${safe(SITE.languages[lang].contact.copied)} ✓`;
        setTimeout(() => {
          const live = $("#copy-email");
          if (live) live.innerHTML = `${safe(SITE.languages[lang].contact.copy)} ${icons.copy}`;
        }, 1900);
      } catch {
        window.location.href = "mailto:" + SITE.email;
      }
    });
  }
  function projectDemoMarkup(p, t) {
    if (!p.demoUrl || !/^BV[0-9A-Za-z]{10}$/.test(p.demoBvid || "")) return "";
    return `<section class="project-demo" aria-label="${safe(t.demo)}"><div class="project-demo-header"><h3>${safe(t.demo)}</h3><a class="simple-link" href="${safe(p.demoUrl)}" target="_blank" rel="noopener noreferrer">${safe(t.watchOnBilibili)} ${icons.out}</a></div><div class="project-demo-player"><iframe src="https://player.bilibili.com/player.html?bvid=${encodeURIComponent(p.demoBvid)}&amp;autoplay=0&amp;danmaku=0" title="${safe(p[lang].title)} · ${safe(t.demo)}" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></section>`;
  }
  function openProject(id) {
    const p = SITE.projectData.find((v) => v.id === id);
    if (!p) return;
    openId = id;
    const t = SITE.languages[lang].projects,
      d = p[lang];
    const node = $("#modal-mount");
    node.innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-project-title"><button type="button" class="modal-close" aria-label="${safe(t.close)}">${icons.close}</button><div class="modal-graphic" aria-hidden="true">${art(p)}</div><div class="modal-body"><div class="modal-caption">${safe(d.category)}</div><h2 id="modal-project-title">${safe(d.title)}</h2><p class="modal-intro">${safe(d.intro)}</p>${projectDemoMarkup(p, t)}<div class="modal-detail"><div><label>${safe(t.role)}</label><p>${safe(d.role)}</p></div><div><label>${safe(t.what)}</label><p>${safe(d.description)}</p></div><div><label>${safe(t.more)}</label><p>${safe(d.note)}</p></div></div><div class="modal-actions${p.latestLink ? " modal-actions-versions" : ""}"><div class="project-tags">${d.tags.map((tag) => `<span>${safe(tag)}</span>`).join("")}</div>${p.latestLink ? `<a class="btn btn-dark" target="_blank" rel="noopener noreferrer" href="${safe(p.latestLink)}">${safe(t.visitLatest)} ${icons.out}</a>` : ""}${p.link ? `<a class="btn ${p.latestLink ? "btn-outline" : "btn-dark"}" target="_blank" rel="noopener noreferrer" href="${safe(p.link)}">${safe(p.latestLink ? t.visitOriginal : t.visit)} ${icons.out}</a>` : p.latestLink ? "" : `<span class="no-public-link">${safe(t.noLink)}</span>`}</div></div></div></div>`;
    document.querySelectorAll("header, main, footer").forEach((el) => (el.inert = true));
    document.body.classList.add("modal-open");
    $(".modal-close").focus();
    $(".modal-close").addEventListener("click", closeModal);
    $(".modal-backdrop").addEventListener("click", (e) => {
      if (e.target.classList.contains("modal-backdrop")) closeModal();
    });
  }
  window.addEventListener("hashchange", syncProject);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (openId) closeModal();
      else if (menuOpen) {
        closeMenu();
        $("#menu-toggle").focus();
      }
    }
  });
  document.addEventListener("click", (e) => {
    if (menuOpen && !e.target.closest("header")) closeMenu();
  });
  render();
  syncProject();
  if (!openId && navItems.includes(location.hash.slice(1)))
    $(location.hash).scrollIntoView({ behavior: "instant" });
})();
