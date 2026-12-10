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
  let active;
  let filter = "Destaques";
  let clipboardGeneration = 0;

  function select(choice) {
    active = choice;
    clipboardGeneration += 1;
    choices.forEach((button) => button.setAttribute("aria-pressed", String(button === choice)));
    panels.forEach((panel) => { panel.hidden = panel.id !== choice?.dataset.project; });
  }

  function matches(choice) {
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
    if (!matches(choice)) filter = "Todos";
    apply(choice, false);
    if (activate) sendProject(choice);
    return true;
  }

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    filter = button.dataset.filter;
    apply();
  });

  document.querySelector("[data-show-updated]")?.addEventListener("click", () => {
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
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented || event.target.closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    search.focus();
  });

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
