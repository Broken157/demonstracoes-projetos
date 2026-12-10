(() => {
  const explorer = document.querySelector(".project-explorer");
  const index = explorer.querySelector(".project-index");
  const indexColumn = explorer.querySelector(".index-column");
  const count = explorer.querySelector(".index-count");
  const filters = document.querySelector(".filters");
  const status = document.querySelector("#projeto-status");
  const choices = [...index.querySelectorAll("[data-project]")];
  const panels = [...explorer.querySelectorAll(".project")];
  const filterButtons = [...filters.querySelectorAll("[data-filter]")];
  const highlights = filterButtons[0];
  const all = filterButtons[1];
  let active;

  function select(choice) {
    active = choice;
    choices.forEach((button) => button.setAttribute("aria-pressed", String(button === choice)));
    panels.forEach((panel) => { panel.hidden = panel.id !== choice.dataset.project; });
  }

  function matches(choice, filter) {
    if (filter === "Todos") return true;
    if (filter === "Destaques") return choice.hasAttribute("data-featured");
    return choice.dataset.category === filter;
  }

  function applyFilter(filterButton, preferred = active, announce = true) {
    const visible = choices.filter((choice) => matches(choice, filterButton.dataset.filter));
    filterButtons.forEach((button) => button.setAttribute("aria-pressed", String(button === filterButton)));
    choices.forEach((choice) => { choice.hidden = !visible.includes(choice); });
    select(visible.includes(preferred) ? preferred : visible[0]);
    const label = visible.length === 1 ? "projeto" : "projetos";
    count.textContent = visible.length + " " + label;
    if (announce) status.textContent = count.textContent + ". Exibindo " + active.querySelector("span").textContent + ".";
  }

  function selectFromHash() {
    const id = window.location.hash.slice(1);
    const choice = choices.find((button) => button.dataset.project === id);
    if (!choice) return false;
    const current = filterButtons.find((button) => button.getAttribute("aria-pressed") === "true");
    applyFilter(matches(choice, current.dataset.filter) ? current : all, choice, false);
    return true;
  }

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (button) applyFilter(button);
  });

  index.addEventListener("click", (event) => {
    const choice = event.target.closest("[data-project]");
    if (!choice) return;
    select(choice);
    status.textContent = "Exibindo " + choice.querySelector("span").textContent + ".";
    if (window.location.protocol !== "file:") history.replaceState(null, "", "#" + choice.dataset.project);
  });

  if (!selectFromHash()) applyFilter(highlights, null, false);
  window.addEventListener("hashchange", selectFromHash);
  explorer.classList.add("is-enhanced");
  indexColumn.hidden = false;
  filters.hidden = false;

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
