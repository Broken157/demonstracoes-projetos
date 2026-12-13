(() => {
  const explorer = document.querySelector(".project-explorer");
  const index = explorer.querySelector(".project-index");
  const indexColumn = explorer.querySelector(".index-column");
  const count = explorer.querySelector(".index-count");
  const status = document.querySelector("#projeto-status");
  const empty = document.querySelector("#projetos-vazio");
  const searchGroup = document.querySelector(".project-search");
  const search = document.querySelector("#project-search");
  const clear = searchGroup.querySelector("[data-clear]");
  const filters = document.querySelector(".filters");
  const choices = [...index.querySelectorAll("[data-project]")];
  const panels = [...explorer.querySelectorAll(".project")];
  const filterButtons = [...filters.querySelectorAll("[data-filter]")];
  const normalize = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
  const searchTerms = new Map(panels.map((panel) => {
    const choice = choices.find((item) => item.dataset.project === panel.id);
    return [panel.id, normalize(choice.textContent + " " + panel.querySelector(".project-body").textContent)];
  }));
  const skillStrip = document.querySelector(".skill-strip");
  const skillButtons = [...skillStrip.querySelectorAll("[data-skill]")];
  const clearSkill = skillStrip.querySelector("[data-skill-clear]");
  const evidence = skillStrip.querySelector(".skill-evidence");
  const task = skillStrip.querySelector("#skill-task");
  const proof = {
    Backend: {
      palco: "Siga uma candidatura pelos passos de interface, API e banco.",
      "simulador-locacao": "Compare o orçamento com as regras de capacidade e preço do Estúdio de Eventos."
    },
    "Automação": {
      pai: "Interrompa uma consulta sem fonte e veja onde a rede do PAI para.",
      umbrael: "Compare um comando local com outro que depende de confirmação no Android."
    },
    Dados: {
      queizy: "Compare o valor registrado com a soma dos itens no Queizy.",
      "simulador-locacao": "Mude o público e o espaço para observar o impacto na estimativa."
    }
  };
  let skill = "";
  let active;
  let filter = "Destaques";
  let clipboardGeneration = 0;

  function select(choice) {
    active = choice;
    clipboardGeneration += 1;
    choices.forEach((button) => button.setAttribute("aria-pressed", String(button === choice)));
    panels.forEach((panel) => { panel.hidden = panel.id !== choice?.dataset.project; });
    const action = proof[skill]?.[choice?.dataset.project];
    evidence.hidden = !action;
    task.textContent = action ?? "";
    clearSkill.hidden = !skill;
    skillButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.skill === skill)));
  }

  function matches(choice) {
    if (skill && !Object.hasOwn(proof[skill], choice.dataset.project)) return false;
    if (filter === "Destaques") return choice.hasAttribute("data-featured");
    if (filter === "Atualizados") return choice.hasAttribute("data-updated");
    return filter === "Todos" || choice.dataset.category === filter;
  }

  function apply(preferred = active, announce = true) {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    const visible = choices.filter((choice) => matches(choice) && terms.every((term) => searchTerms.get(choice.dataset.project).includes(term)));
    filterButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === filter)));
    choices.forEach((choice) => { choice.hidden = !visible.includes(choice); });
    select(visible.includes(preferred) ? preferred : visible[0]);
    count.textContent = visible.length + (visible.length === 1 ? " projeto" : " projetos");
    empty.hidden = visible.length > 0;
    clear.hidden = search.value.length === 0;
    if (announce) status.textContent = visible.length ? count.textContent + ". Exibindo " + active.querySelector("span").textContent + "." : "Nenhum projeto encontrado.";
  }

  function clearSearch() {
    search.value = "";
    apply();
  }

  function sendProject(choice, source) {
    const project = document.getElementById(choice.dataset.project);
    document.dispatchEvent(new CustomEvent("portfolio:projeto", { detail: { project, source } }));
  }

  function selectFromHash(activate = false) {
    const id = window.location.hash.slice(1);
    const choice = choices.find((button) => button.dataset.project === id);
    if (!choice) return false;
    search.value = "";
    if (skill && !Object.hasOwn(proof[skill], id)) skill = "";
    if (!matches(choice)) filter = "Todos";
    apply(choice, false);
    if (activate) sendProject(choice);
    return true;
  }

  function openInteraction(id, challenge = false) {
    const project = document.getElementById(id);
    if (!project) return;
    const focus = () => {
      const interaction = project.querySelector(".project-mini");
      if (project.hidden) return;
      const workshop = challenge && interaction?.querySelector(".lanterna-oficina");
      if (workshop) workshop.open = true;
      const target = workshop ? workshop.querySelector("summary") : interaction?.querySelector("h4") ?? project.querySelector("h3");
      if (!target) return;
      if (!workshop) target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start", behavior: "smooth" });
    };
    if (!project.querySelector(".project-mini") || project.querySelector(".project-mini[data-ready]")) focus();
    else project.addEventListener("portfolio:interacao-pronta", focus, { once: true });
  }

  skillStrip.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.hasAttribute("data-skill-clear")) {
      const selectedSkill = skillButtons.find(item => item.dataset.skill === skill);
      skill = "";
      filter = "Todos";
      apply(active);
      selectedSkill?.focus();
      return;
    }
    if (button.hasAttribute("data-open-evidence")) {
      if (active) openInteraction(active.dataset.project);
      return;
    }
    skill = button.dataset.skill === skill ? "" : button.dataset.skill ?? "";
    filter = "Todos";
    search.value = "";
    const firstMatch = skill && choices.find(choice => choice.dataset.project === Object.keys(proof[skill])[0]);
    apply(firstMatch || active);
  });

  document.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-challenge], a[data-ir-ficha]");
    if (!link || location.protocol === "file:" || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    if (selectFromHash(true)) openInteraction(link.hash.slice(1), link.hasAttribute("data-challenge"));
  });

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    skill = "";
    filter = button.dataset.filter;
    apply();
  });

  document.querySelector("[data-show-updated]")?.addEventListener("click", () => {
    skill = "";
    filter = "Atualizados";
    search.value = "";
    apply();
  });

  search.addEventListener("input", () => {
    if (filter === "Destaques" && search.value.trim()) filter = "Todos";
    apply();
  });
  search.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && search.value) { event.preventDefault(); clearSearch(); }
  });
  clear.addEventListener("click", () => { clearSearch(); search.focus(); });

  index.addEventListener("click", (event) => {
    const choice = event.target.closest("[data-project]");
    if (!choice) return;
    select(choice);
    status.textContent = "Exibindo " + choice.querySelector("span").textContent + ".";
    if (window.location.protocol !== "file:") history.replaceState(null, "", "#" + choice.dataset.project);
    sendProject(choice, choice);
  });

  explorer.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-share]");
    if (!button) return;
    const run = ++clipboardGeneration;
    const url = new URL("https://broken157.github.io/demonstracoes-projetos/portfolio/");
    url.hash = button.closest(".project").id;
    try {
      await navigator.clipboard.writeText(url.href);
      if (run === clipboardGeneration) status.textContent = "Link do projeto copiado.";
      button.textContent = "Link copiado";
      setTimeout(() => { button.textContent = "Copiar link"; }, 2000);
    } catch {
      window.prompt("Link público do projeto", url.href);
    }
  });

  if (!selectFromHash()) apply(null, false);
  window.addEventListener("hashchange", () => selectFromHash(true));
  document.querySelector("#fio-destino").addEventListener("click", event => {
    if (event.currentTarget.hash === location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      selectFromHash(true);
    }
  });
  explorer.classList.add("is-enhanced");
  indexColumn.hidden = false;
  searchGroup.hidden = false;
  filters.hidden = false;
  skillStrip.hidden = false;
  explorer.querySelectorAll("[data-share]").forEach((button) => { button.hidden = false; });

  const tiltAllowed = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const previews = document.querySelectorAll(".project-preview");
  function resetTilt(preview) {
    preview.style.removeProperty("--tilt-x");
    preview.style.removeProperty("--tilt-y");
  }
  tiltAllowed.addEventListener("change", () => previews.forEach(resetTilt));
  previews.forEach((preview) => {
    preview.addEventListener("pointermove", (event) => {
      if (!tiltAllowed.matches || event.pointerType === "touch") return;
      const bounds = preview.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - .5;
      const y = (event.clientY - bounds.top) / bounds.height - .5;
      preview.style.setProperty("--tilt-x", (-y * 8) + "deg");
      preview.style.setProperty("--tilt-y", (x * 10) + "deg");
    });
    preview.addEventListener("pointerleave", () => resetTilt(preview));
  });
})();
