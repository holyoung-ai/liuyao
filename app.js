(() => {
  "use strict";

  const HEXAGRAMS = window.ICHING_HEXAGRAMS || [];
  const HEX_BY_BINARY = new Map(HEXAGRAMS.map((hex) => [hex.binary, hex]));

  const CATEGORIES = [
    { key: "career", label: "事业前程", mark: "业", desc: "求职 · 升迁 · 项目", placeholder: "例如：这次跳槽，是否适合我？" },
    { key: "money", label: "财运求财", mark: "财", desc: "收入 · 投资 · 回款", placeholder: "例如：这笔投资，眼下是否宜进？" },
    { key: "love", label: "感情姻缘", mark: "缘", desc: "单身 · 复合 · 相处", placeholder: "例如：我和对方的关系，会走向哪里？" },
    { key: "study", label: "学业考试", mark: "学", desc: "考试 · 进修 · 面试", placeholder: "例如：这次考试，我应把重心放在哪里？" },
    { key: "people", label: "人际贵人", mark: "人", desc: "贵友 · 关系 · 人脉", placeholder: "例如：我该主动联系这位贵人吗？" },
    { key: "travel", label: "出行迁移", mark: "行", desc: "旅行 · 迁居 · 远行", placeholder: "例如：这次远行，是否顺利？" },
    { key: "cooperation", label: "合作共事", mark: "合", desc: "合伙 · 签约 · 团队", placeholder: "例如：这次合作，能否谈成？" },
    { key: "decision", label: "综合决策", mark: "断", desc: "取舍 · 时机 · 方向", placeholder: "例如：眼前两个方向，我该如何取舍？" }
  ];

  const TOSS_TYPES = {
    6: { name: "老阴", yang: false, moving: true, mark: "×", backsText: "三字", note: "阴极而变，事有转折。" },
    7: { name: "少阳", yang: true, moving: false, mark: "", backsText: "一背二字", note: "阳爻安静，守中待时。" },
    8: { name: "少阴", yang: false, moving: false, mark: "", backsText: "二背一字", note: "阴爻安静，宜守不宜急进。" },
    9: { name: "老阳", yang: true, moving: true, mark: "○", backsText: "三背", note: "阳极而变，动象已现。" }
  };

  const POSITIONS = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];
  const ORDINALS = ["一", "二", "三", "四", "五", "六"];
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const state = {
    category: null,
    question: "",
    tosses: [],
    pending: null,
    busy: false,
    complete: false,
    startedAt: null,
    result: null,
    tossTimer: 0
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    setupView: $("setupView"),
    castView: $("castView"),
    resultView: $("resultView"),
    howBtn: $("howBtn"),
    howDialog: $("howDialog"),
    howCloseBtn: $("howCloseBtn"),
    howGotItBtn: $("howGotItBtn"),
    categoryGrid: $("categoryGrid"),
    setupForm: $("setupForm"),
    question: $("question"),
    charCount: $("charCount"),
    startBtn: $("startBtn"),
    castStepText: $("castStepText"),
    castQuestion: $("castQuestion"),
    castMiniHex: $("castMiniHex"),
    castMiniCount: $("castMiniCount"),
    coins: $("coins"),
    castReadout: $("castReadout"),
    tossBtn: $("tossBtn"),
    liveHex: $("liveHex"),
    progressCount: $("progressCount"),
    buildCategory: $("buildCategory"),
    buildQuestion: $("buildQuestion"),
    restartBtn: $("restartBtn"),
    resetDialog: $("resetDialog"),
    resultCategory: $("resultCategory"),
    resultTime: $("resultTime"),
    resultOrder: $("resultOrder"),
    resultName: $("resultName"),
    resultFortune: $("resultFortune"),
    resultQuestion: $("resultQuestion"),
    resultSummary: $("resultSummary"),
    hexPair: $("hexPair"),
    judgementText: $("judgementText"),
    imageText: $("imageText"),
    omenText: $("omenText"),
    summaryText: $("summaryText"),
    generalAdvice: $("generalAdvice"),
    readingCategory: $("readingCategory"),
    readingFortune: $("readingFortune"),
    readingOmen: $("readingOmen"),
    readingAdvice: $("readingAdvice"),
    readingWatermark: $("readingWatermark"),
    movingSection: $("movingSection"),
    changedSection: $("changedSection"),
    copyBtn: $("copyBtn"),
    againBtn: $("againBtn"),
    toast: $("toast")
  };

  let toastTimer = 0;
  let copyButtonMarkup = "";

  init();

  function init() {
    renderCategories();
    bindEvents();
    renderCoinsIdle();
    renderLiveHex();
    updateStartState();
    copyButtonMarkup = els.copyBtn.innerHTML;
    document.body.dataset.view = "setup";
  }

  function renderCategories() {
    els.categoryGrid.innerHTML = CATEGORIES.map((cat) => `
      <button class="category" type="button" data-key="${cat.key}" aria-pressed="false">
        <span class="cat-mark" aria-hidden="true">${cat.mark}</span>
        <span>
          <span class="cat-name">${cat.label}</span>
          <span class="cat-desc">${cat.desc}</span>
        </span>
        <span class="cat-check" aria-hidden="true"></span>
      </button>
    `).join("");

    els.categoryGrid.querySelectorAll(".category").forEach((button) => {
      button.addEventListener("click", () => selectCategory(button.dataset.key));
    });
  }

  function bindEvents() {
    els.question.addEventListener("input", () => {
      els.charCount.textContent = `${els.question.value.length} / 80`;
    });

    els.setupForm.addEventListener("submit", startDivination);
    els.tossBtn.addEventListener("click", handleTossClick);
    els.restartBtn.addEventListener("click", () => els.resetDialog.showModal());
    els.resetDialog.addEventListener("close", () => {
      if (els.resetDialog.returnValue === "confirm") {
        resetToSetup(true);
      }
    });

    els.howBtn.addEventListener("click", () => els.howDialog.showModal());
    els.howCloseBtn.addEventListener("click", () => els.howDialog.close());
    els.howGotItBtn.addEventListener("click", () => els.howDialog.close());
    els.howDialog.addEventListener("click", (event) => {
      if (event.target === els.howDialog) els.howDialog.close();
    });

    els.copyBtn.addEventListener("click", copyResult);
    els.againBtn.addEventListener("click", () => resetToSetup(true));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !els.setupView.hidden) {
        if (state.category) startDivination(event);
      }
    });
  }

  function selectCategory(key) {
    const category = CATEGORIES.find((item) => item.key === key);
    if (!category) return;

    state.category = key;
    els.categoryGrid.querySelectorAll(".category").forEach((button) => {
      const selected = button.dataset.key === key;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    els.question.placeholder = category.placeholder;
    updateStartState();
  }

  function updateStartState() {
    els.startBtn.disabled = !state.category;
  }

  function startDivination(event) {
    event.preventDefault();
    if (!state.category) {
      showToast("请先选择所测之事");
      return;
    }

    window.clearTimeout(state.tossTimer);
    state.tossTimer = 0;

    const category = CATEGORIES.find((item) => item.key === state.category);
    state.question = els.question.value.trim().slice(0, 80);
    state.tosses = [];
    state.pending = null;
    state.busy = false;
    state.complete = false;
    state.startedAt = new Date();
    state.result = null;

    els.castQuestion.textContent = state.question
      ? `“${state.question}”`
      : `${category.label} · 心中所问，默念即可。`;
    els.buildCategory.textContent = `${category.mark} · ${category.label}`;
    els.buildQuestion.textContent = state.question || "心中默念所问之事";
    els.progressCount.textContent = "0 / 6";
    els.liveHex.classList.remove("is-complete");
    els.castStepText.textContent = `第 1 爻 / 共 6 爻`;
    els.castReadout.innerHTML = `<span class="readout-idle">静心，深吸一口气。第一爻，自下而上。</span>`;
    els.tossBtn.disabled = false;
    setTossButton("掷下三枚铜钱", false);

    renderCoinsIdle();
    renderLiveHex();
    showView("cast");
    document.title = `${category.label} · 六爻起卦`;

    window.setTimeout(() => els.tossBtn.focus({ preventScroll: true }), 120);
  }

  function showView(viewName) {
    const views = {
      setup: els.setupView,
      cast: els.castView,
      result: els.resultView
    };

    Object.entries(views).forEach(([name, element]) => {
      element.hidden = name !== viewName;
    });

    document.body.dataset.view = viewName;

    const html = document.documentElement;
    const previousBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    html.style.scrollBehavior = previousBehavior;
  }

  function updateCastStep() {
    const next = Math.min(state.tosses.length + 1, 6);
    els.castStepText.textContent = state.complete
      ? "六爻已定"
      : `第 ${next} 爻 / 共 6 爻`;
  }

  function setTossButton(label, isRecord) {
    const labelElement = els.tossBtn.querySelector("span");
    if (labelElement) labelElement.textContent = label;
    els.tossBtn.classList.toggle("is-record", Boolean(isRecord));
  }

  function randomSide() {
    let value;
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      const buffer = new Uint32Array(1);
      window.crypto.getRandomValues(buffer);
      value = buffer[0];
    } else {
      value = Math.floor(Math.random() * 4294967296);
    }
    return value % 2 === 0 ? "back" : "char";
  }

  function coinMarkup(glyph, sideText, spinning = false) {
    return `
      <div class="coin-unit">
        <div class="coin-disc${spinning ? " is-spinning" : ""}" aria-hidden="true">
          <span class="coin-square"></span>
          <span class="coin-glyph">${glyph}</span>
        </div>
        <span class="coin-side">${sideText}</span>
      </div>
    `;
  }

  function renderCoinsIdle() {
    els.coins.innerHTML = coinMarkup("·", "待掷") + coinMarkup("·", "待掷") + coinMarkup("·", "待掷");
    els.coins.setAttribute("aria-label", "三枚铜钱，尚未投掷");
  }

  function renderCoinsSpinning() {
    els.coins.innerHTML = coinMarkup("…", "翻转中", true) + coinMarkup("…", "翻转中", true) + coinMarkup("…", "翻转中", true);
    els.coins.setAttribute("aria-label", "三枚铜钱正在翻转");
  }

  function renderCoinsResult(toss) {
    const units = Array.from(els.coins.querySelectorAll(".coin-unit"));
    const sideNames = toss.sides.map((side) => side === "back" ? "背 · 阳" : "字 · 阴");
    const summary = toss.sides.map((side) => side === "back" ? "背" : "字").join("、");

    units.forEach((unit, index) => {
      const side = toss.sides[index];
      const disc = unit.querySelector(".coin-disc");
      const glyph = unit.querySelector(".coin-glyph");
      const label = unit.querySelector(".coin-side");

      if (disc) disc.classList.remove("is-spinning");
      unit.classList.toggle("is-back", side === "back");
      unit.classList.toggle("is-char", side === "char");
      if (glyph) glyph.textContent = side === "back" ? "背" : "字";
      if (label) label.textContent = sideNames[index];
    });

    els.coins.setAttribute(
      "aria-label",
      `三枚铜钱结果：${summary}。共${toss.backs}背，得${toss.type.name}${toss.type.moving ? "，为动爻" : ""}`
    );
  }

  function performToss() {
    if (state.busy || state.pending || state.complete) return;

    state.busy = true;
    const sides = [randomSide(), randomSide(), randomSide()];
    const backs = sides.filter((side) => side === "back").length;
    const sum = 6 + backs;
    const type = TOSS_TYPES[sum];
    const toss = { sides, backs, sum, type, bit: type.yang ? "1" : "0" };

    state.pending = toss;
    renderCoinsSpinning();
    els.castReadout.innerHTML = `<span class="readout-idle">铜钱离手，听其落定。</span>`;
    setTossButton("铜钱翻转中…", false);
    els.tossBtn.disabled = true;

    state.tossTimer = window.setTimeout(() => {
      state.tossTimer = 0;
      state.busy = false;
      renderCoinsResult(toss);
      renderTossReadout(toss);
      setTossButton(
        state.tosses.length === 5 ? "收下此爻 · 六爻成卦" : "收下此爻 · 再掷一爻",
        true
      );
      els.tossBtn.disabled = false;
      els.tossBtn.focus({ preventScroll: true });
    }, reduceMotion ? 280 : 1120);
  }

  function renderTossReadout(toss) {
    const movingTag = toss.type.moving
      ? `<em class="toss-moving">${toss.type.mark} 动爻</em>`
      : "";
    const backsText = toss.backs === 0
      ? "三字"
      : toss.backs === 3
        ? "三背"
        : `${toss.backs} 背 · ${3 - toss.backs} 字`;

    els.castReadout.innerHTML = `
      <span class="toss-result">
        <span class="toss-backs">${backsText}</span>
        <span class="toss-type">${toss.type.name}</span>
        ${movingTag}
        <span class="toss-note">${toss.type.note}</span>
      </span>
    `;
  }

  function handleTossClick() {
    if (state.busy) return;
    if (state.complete) {
      renderResult();
      return;
    }
    if (state.pending) {
      commitToss();
      return;
    }
    performToss();
  }

  function commitToss() {
    if (state.busy || !state.pending) return;

    const toss = state.pending;
    state.pending = null;
    state.tosses.push(toss);
    els.progressCount.textContent = `${state.tosses.length} / 6`;
    renderLiveHex(state.tosses.length - 1);

    if (state.tosses.length === 6) {
      state.complete = true;
      els.liveHex.classList.add("is-complete");
      updateCastStep();
      els.castReadout.innerHTML = `<span class="toss-note">六爻已成。卦象已定，静候一息，再看卦解。</span>`;
      setTossButton("六爻已成 · 查看卦解", false);
      els.tossBtn.disabled = false;
    } else {
      updateCastStep();
      renderCoinsIdle();
      els.castReadout.innerHTML = `<span class="readout-idle">第 ${ORDINALS[state.tosses.length - 1]} 爻已定。静一息，再掷下一爻。</span>`;
      setTossButton("掷下三枚铜钱", false);
      els.tossBtn.disabled = false;
    }
  }

  function lineMarkup(index, toss, isNew) {
    if (!toss) {
      return `
        <div class="hex-row is-empty" data-pos="${index + 1}">
          <span class="hex-pos">${POSITIONS[index]}</span>
          <div class="hex-line"></div>
          <span class="hex-move"></span>
        </div>
      `;
    }

    const yang = toss.bit === "1";
    const bars = yang
      ? `<span class="hex-bar"></span>`
      : `<span class="hex-bar"></span><span class="hex-bar"></span>`;

    return `
      <div class="hex-row${isNew ? " is-new" : ""}" data-pos="${index + 1}">
        <span class="hex-pos">${POSITIONS[index]}</span>
        <div class="hex-line ${yang ? "yang" : "yin"}">${bars}</div>
        <span class="hex-move" aria-label="${toss.type.moving ? "动爻" : ""}">${toss.type.moving ? toss.type.mark : ""}</span>
      </div>
    `;
  }

  function renderLiveHex(newestIndex = -1) {
    const rows = [];
    for (let index = 5; index >= 0; index -= 1) {
      rows.push(lineMarkup(index, state.tosses[index], index === newestIndex));
    }
    els.liveHex.innerHTML = rows.join("");

    renderMiniProgress();

    if (!state.tosses.length) {
      els.liveHex.setAttribute("aria-label", "当前卦象，尚无爻");
      return;
    }

    const description = state.tosses.map((toss, index) => {
      return `${POSITIONS[index]}${toss.type.name}${toss.type.moving ? "动爻" : ""}`;
    }).join("，");

    els.liveHex.setAttribute("aria-label", `当前已得${state.tosses.length}爻，自下而上：${description}`);
  }

  function renderMiniProgress() {
    if (!els.castMiniHex) return;

    const rows = [];
    for (let index = 5; index >= 0; index -= 1) {
      const toss = state.tosses[index];
      if (!toss) {
        rows.push(`<span class="cast-mini-line is-empty"></span>`);
        continue;
      }
      const yang = toss.bit === "1";
      rows.push(`
        <span class="cast-mini-line ${yang ? "yang" : "yin"}${toss.type.moving ? " is-moving" : ""}">
          <span class="cast-mini-seg"></span>${yang ? "" : '<span class="cast-mini-seg"></span>'}
        </span>
      `);
    }

    els.castMiniHex.innerHTML = rows.join("");
    if (els.castMiniCount) {
      els.castMiniCount.textContent = `${state.tosses.length} / 6`;
    }
  }

  function renderResult() {
    if (state.tosses.length !== 6) return;

    const benBinary = state.tosses.map((toss) => toss.bit).join("");
    const movingPositions = state.tosses
      .map((toss, index) => toss.type.moving ? index : -1)
      .filter((index) => index >= 0);
    const changedBinary = state.tosses
      .map((toss) => toss.type.moving ? (toss.bit === "1" ? "0" : "1") : toss.bit)
      .join("");

    const ben = HEX_BY_BINARY.get(benBinary);
    const bian = HEX_BY_BINARY.get(changedBinary);
    const category = CATEGORIES.find((item) => item.key === state.category);

    if (!ben || !bian || !category) {
      showToast("卦象数据加载异常，请刷新页面后重试");
      return;
    }

    const reading = ben.readings[category.key] || {
      fortune: ben.fortune,
      omen: ben.omen,
      advice: ben.advice
    };
    const rule = getMovingRule(ben, bian, movingPositions);
    const hasChange = movingPositions.length > 0;

    state.result = { ben, bian, category, reading, rule, hasChange, movingPositions };

    els.resultCategory.textContent = `${category.mark} · ${category.label}`;
    els.resultTime.textContent = formatDate(state.startedAt || new Date());
    els.resultOrder.textContent = ben.order;
    els.resultName.textContent = ben.fullName;
    els.resultFortune.innerHTML = `
      <span class="fortune-pill">${escapeHTML(ben.fortune)}</span>
      ${hasChange ? `<span class="fortune-pill">之卦 · ${escapeHTML(bian.fortune)}</span>` : ""}
    `;
    els.resultQuestion.textContent = state.question
      ? `“${state.question}”`
      : `${category.label}之问，心念已定。`;
    els.resultSummary.textContent = ben.summary;
    els.hexPair.innerHTML = buildHexPair(ben, bian, movingPositions, hasChange);

    els.judgementText.textContent = ben.judgement;
    els.imageText.textContent = ben.image;
    els.omenText.textContent = ben.omen;
    els.summaryText.textContent = ben.summary;
    els.generalAdvice.textContent = ben.advice;
    els.readingCategory.textContent = category.label;
    els.readingFortune.textContent = reading.fortune || ben.fortune;
    els.readingOmen.textContent = reading.omen || ben.omen;
    els.readingAdvice.textContent = reading.advice || ben.advice;
    els.readingWatermark.textContent = ben.symbol;

    renderMovingSection(ben, bian, movingPositions, rule);
    renderChangedSection(ben, bian, hasChange);

    showView("result");
    document.title = `${ben.fullName} · 六爻卦解`;
    window.setTimeout(() => els.resultName.focus({ preventScroll: true }), 130);
  }

  function miniBars(binary, movingPositions, showMoves) {
    const rows = [];
    for (let index = 5; index >= 0; index -= 1) {
      const yang = binary[index] === "1";
      const changing = showMoves && movingPositions.includes(index);
      const mark = changing ? (yang ? "○" : "×") : "";
      rows.push(`
        <div class="mini-line ${yang ? "yang" : "yin"}${changing ? " changing" : ""}">
          <span class="mini-track">
            <span class="mini-bar"></span>${yang ? "" : '<span class="mini-bar"></span>'}
          </span>
          <span class="mini-move" aria-hidden="true">${mark}</span>
        </div>
      `);
    }
    return `<div class="mini-hex" aria-hidden="true">${rows.join("")}</div>`;
  }

  function hexFigure(hex, movingPositions, label, showMoves) {
    const positionText = `上卦${hex.upper.name} · 下卦${hex.lower.name}`;
    const changingText = showMoves && movingPositions.length
      ? `，${movingPositions.length}个动爻`
      : "";
    return `
      <div class="hex-figure" aria-label="${label}：${hex.fullName}，${positionText}${changingText}">
        <div class="hex-figure-head">
          <span>${label}</span>
          <span>第 ${hex.order} 卦</span>
        </div>
        ${miniBars(hex.binary, movingPositions, showMoves)}
        <div class="hex-figure-foot">
          <h2>${hex.fullName}</h2>
          <p>${positionText}</p>
        </div>
      </div>
    `;
  }

  function buildHexPair(ben, bian, movingPositions, hasChange) {
    const benFigure = hexFigure(ben, movingPositions, "本卦", true);
    const bianFigure = hasChange
      ? hexFigure(bian, movingPositions, "变卦", false)
      : `
        <div class="hex-figure is-absent" aria-label="无变卦，六爻安静">
          <div class="hex-figure-head">
            <span>变卦</span>
            <span>无</span>
          </div>
          <div class="absent-body">
            <span class="absent-seal">静</span>
            <p>六爻安静 · 无变卦</p>
          </div>
          <div class="hex-figure-foot">
            <h2>守本卦</h2>
            <p>无动爻，以本卦卦辞为断</p>
          </div>
        </div>
      `;

    return `
      ${benFigure}
      <div class="change-arrow" aria-hidden="true"><span>之</span></div>
      ${bianFigure}
    `;
  }

  function getMovingRule(ben, bian, positions) {
    const count = positions.length;

    if (count === 0) {
      return {
        badge: "静卦",
        title: "六爻安静 · 以本卦卦辞为断",
        desc: "此卦没有动爻，事情的主调相对稳定。先按本卦卦辞与所问类别的启示行事，不必急于求变。",
        refs: []
      };
    }

    if (count === 1) {
      const index = positions[0];
      return {
        badge: "一爻动",
        title: "一爻独动 · 以动爻为断",
        desc: `取本卦${POSITIONS[index]}（${ben.lines[index].label}）的爻辞为断。这一爻，是此次所问最明显的变处。`,
        refs: [{ kind: "line", hex: ben, index, primary: true }]
      };
    }

    if (count === 2) {
      const ordered = [...positions].sort((a, b) => b - a);
      return {
        badge: "二爻动",
        title: "两爻俱动 · 以上爻为主",
        desc: "两爻发动，兼看两条动爻爻辞，并以上位动爻为主。两处变化互相参看，不必只执一端。",
        refs: ordered.map((index, refIndex) => ({
          kind: "line", hex: ben, index, primary: refIndex === 0
        }))
      };
    }

    if (count === 3) {
      return {
        badge: "三爻动",
        title: "三爻发动 · 本卦为主，兼看变卦",
        desc: "三爻发动，以本卦卦辞为主，兼看之卦卦辞。本卦看当下处境，之卦看事情去向。",
        refs: [
          { kind: "gua", hex: ben, label: "本卦", primary: true },
          { kind: "gua", hex: bian, label: "之卦", primary: false }
        ]
      };
    }

    if (count === 4) {
      const still = [0, 1, 2, 3, 4, 5].filter((index) => !positions.includes(index));
      return {
        badge: "四爻动",
        title: "四爻发动 · 取变卦静爻",
        desc: "四爻发动，取变卦中两个静爻的爻辞为断，并以下位静爻为主。变中之静，反是事情的落脚处。",
        refs: still.map((index, refIndex) => ({
          kind: "line", hex: bian, index, primary: refIndex === 0
        }))
      };
    }

    if (count === 5) {
      const still = [0, 1, 2, 3, 4, 5].find((index) => !positions.includes(index));
      return {
        badge: "五爻动",
        title: "五爻发动 · 取变卦静爻",
        desc: "五爻发动，取变卦中唯一静爻的爻辞为断。满盘皆动，唯此一爻不动，正是可守之处。",
        refs: [{ kind: "line", hex: bian, index: still, primary: true }]
      };
    }

    if ((ben.name === "乾" || ben.name === "坤") && ben.yong) {
      return {
        badge: "六爻动",
        title: `六爻皆动 · ${ben.name === "乾" ? "用九" : "用六"}`,
        desc: "六爻全动，是本卦走到极处、将全然转为他卦之象。乾卦用九、坤卦用六，取此专辞为断。",
        refs: [{ kind: "yong", hex: ben, primary: true }]
      };
    }

    return {
      badge: "六爻动",
      title: "六爻皆动 · 以变卦为断",
      desc: "六爻全动，事情将发生整体转折。此时以变卦卦辞为主，看变化之后的新局，而非据守旧象。",
      refs: [{ kind: "gua", hex: bian, label: "之卦", primary: true }]
    };
  }

  function parseYong(text) {
    if (!text) return { label: "用辞", body: "" };
    const match = text.match(/^([^：:]{1,6})[：:]\s*(.*)$/);
    if (match) return { label: match[1].trim(), body: match[2].trim() };
    return { label: "用辞", body: text.trim() };
  }

  function refMarkup(ref, showPrimary) {
    const primaryClass = ref.primary ? " is-primary" : "";
    const primaryTag = showPrimary && ref.primary ? `<span class="line-primary-tag">主断</span>` : "";

    if (ref.kind === "line") {
      const line = ref.hex.lines[ref.index];
      const kind = ref.hex === state.result.ben ? "本卦动爻" : "变卦静爻";
      return `
        <div class="line-ref${primaryClass}">
          <div class="line-ref-head">
            <span class="line-name">${line.label}</span>
            <span class="line-kind">${kind}</span>
            ${primaryTag}
          </div>
          <blockquote>${escapeHTML(line.text)}</blockquote>
          <p class="line-plain">${escapeHTML(line.plain)}</p>
        </div>
      `;
    }

    if (ref.kind === "yong") {
      const yong = parseYong(ref.hex.yong);
      return `
        <div class="line-ref${primaryClass}">
          <div class="line-ref-head">
            <span class="line-name">${escapeHTML(yong.label)}</span>
            <span class="line-kind">用辞 · 六爻皆动</span>
            ${primaryTag}
          </div>
          <blockquote>${escapeHTML(yong.body)}</blockquote>
          <p class="line-plain">六爻全动时，以此专辞总断。物极必反，盛极当收，宜退一步看全局。</p>
        </div>
      `;
    }

    return `
      <div class="line-ref${primaryClass}">
        <div class="line-ref-head">
          <span class="line-name">${ref.label}</span>
          <span class="line-kind">${ref.label === "本卦" ? "当下之势" : "变化之向"}</span>
          ${primaryTag}
        </div>
        <blockquote>${escapeHTML(ref.hex.judgement)}</blockquote>
        <p class="line-plain">${escapeHTML(ref.hex.summary)}</p>
      </div>
    `;
  }

  function renderMovingSection(ben, bian, positions, rule) {
    if (!positions.length) {
      els.movingSection.innerHTML = `
        <div class="quiet-card">
          <span class="quiet-seal" aria-hidden="true">静</span>
          <div>
            <p class="kicker">动爻 · 无</p>
            <h2>六爻安静，以本卦卦辞为断</h2>
            <p>此卦没有动爻，事情主调较稳。可先照本卦卦辞与所问类别的启示行事，不必为了求变而变；守住当下该守的分寸，时机自会显现。</p>
          </div>
        </div>
      `;
      return;
    }

    const showPrimary = rule.refs.length > 1;
    const refsHTML = rule.refs.map((ref) => refMarkup(ref, showPrimary)).join("");
    const allLines = [...positions].sort((a, b) => a - b).map((index) => {
      const line = ben.lines[index];
      return `
        <div class="all-line-item">
          <strong>${line.label}${ben.binary[index] === "1" ? " · 阳动" : " · 阴动"}</strong>
          <p>${escapeHTML(line.text)}</p>
        </div>
      `;
    }).join("");

    els.movingSection.innerHTML = `
      <div class="section-head">
        <div>
          <p class="kicker">动爻 · ${positions.length} 爻发动</p>
          <h2>${escapeHTML(rule.title)}</h2>
        </div>
        <span class="rule-badge">${rule.badge}</span>
      </div>
      <p class="rule-desc">${escapeHTML(rule.desc)}</p>
      <div class="focus-lines${rule.refs.length === 1 ? " single" : ""}">
        ${refsHTML}
      </div>
      ${positions.length > 1 ? `
        <details class="all-lines">
          <summary>展开全部动爻原文</summary>
          <div class="all-lines-grid">${allLines}</div>
        </details>
      ` : ""}
    `;
  }

  function renderChangedSection(ben, bian, hasChange) {
    if (!hasChange) {
      els.changedSection.innerHTML = "";
      els.changedSection.hidden = true;
      return;
    }

    els.changedSection.hidden = false;
    els.changedSection.innerHTML = `
      <div class="changed-watermark" aria-hidden="true">之</div>
      <div class="changed-head">
        <div>
          <p class="kicker">之卦 · 事之所往</p>
          <h2>${bian.fullName}</h2>
        </div>
        <span class="fortune-pill">${escapeHTML(bian.fortune)}</span>
      </div>
      <div class="changed-grid">
        <div class="changed-copy">
          <p>${escapeHTML(bian.summary)}</p>
          <blockquote>${escapeHTML(bian.judgement)}</blockquote>
        </div>
        <div class="changed-guide">
          <span>变卦启示</span>
          <p>${escapeHTML(bian.advice)}</p>
        </div>
      </div>
    `;
  }

  function resetToSetup(preserveCategory) {
    window.clearTimeout(state.tossTimer);
    state.tossTimer = 0;
    state.tosses = [];
    state.pending = null;
    state.busy = false;
    state.complete = false;
    state.startedAt = null;
    state.result = null;
    state.question = "";

    if (!preserveCategory) {
      state.category = null;
      els.categoryGrid.querySelectorAll(".category").forEach((button) => {
        button.classList.remove("is-selected");
        button.setAttribute("aria-pressed", "false");
      });
    }

    els.question.value = "";
    els.charCount.textContent = "0 / 80";
    const category = CATEGORIES.find((item) => item.key === state.category);
    els.question.placeholder = category ? category.placeholder : "选好类别后，再写下心中所问。";
    updateStartState();
    showView("setup");
    document.title = "观象 · 六爻铜钱起卦";
    window.setTimeout(() => els.categoryGrid.querySelector(".category.is-selected")?.focus({ preventScroll: true }), 100);
  }

  async function copyResult() {
    if (!state.result) return;

    const { ben, bian, category, reading, rule, hasChange, movingPositions } = state.result;
    const text = [
      "【观象 · 六爻】",
      `${category.label}${state.question ? `｜${state.question}` : ""}`,
      `起卦时间：${formatDate(state.startedAt || new Date())}`,
      `本卦：${ben.fullName}（第 ${ben.order} 卦）`,
      `变卦：${hasChange ? bian.fullName : "六爻安静，无变卦"}`,
      "",
      `卦辞：${ben.judgement}`,
      `象曰：${ben.image}`,
      `卦意：${ben.omen}`,
      `应你所问：${reading.omen}`,
      `行止建议：${reading.advice}`,
      movingPositions.length
        ? `动爻：${movingPositions.length} 爻发动，${rule.title}。${rule.desc}`
        : "动爻：无。六爻安静，以本卦卦辞为断。",
      hasChange ? `变卦启示：${bian.advice}` : "",
      "",
      "—— 观象 · 六爻（传统文化体验，仅供参考）"
    ].filter(Boolean).join("\n");

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand("copy");
        textarea.remove();
        if (!copied) throw new Error("copy failed");
      }
      const original = copyButtonMarkup;
      els.copyBtn.textContent = "已复制";
      showToast("卦解已复制到剪贴板");
      window.setTimeout(() => { els.copyBtn.innerHTML = original; }, 1800);
    } catch (error) {
      showToast("复制失败，请手动选择文字");
    }
  }

  function formatDate(date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${year}年${month}月${day}日 · ${hours}:${minutes}`;
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2200);
  }

  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
})();
