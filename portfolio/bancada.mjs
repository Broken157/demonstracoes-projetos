import { scenarios } from "./percursos.mjs";

const explorer = document.querySelector(".project-explorer");
const dialog = document.querySelector("#project-workbench");
const dialogTitle = document.querySelector("#workbench-title");
const scenarioTitle = document.querySelector("#workbench-scenario");
const instructions = document.querySelector("#workbench-instructions");
const viewport = document.querySelector("#workbench-viewport");
const external = document.querySelector("#workbench-external");
const mark = document.querySelector("#workbench-complete");
const status = document.querySelector("#workbench-status");
const visited = new Set();
let opened;

const buttonLabel = (id, index, title) => visited.has(id + "/" + index) ? title + " · feito" : title;

function addBench(project) {
  const items = scenarios[project.id];
  if (!items) return;
  const title = document.createElement("h4");
  title.textContent = "Experimente o projeto";
  title.id = project.id + "-bancada";
  const bench = document.createElement("section");
  bench.className = "project-bench";
  bench.setAttribute("aria-labelledby", title.id);
  const paths = document.createElement("div");
  paths.className = "project-paths";
  items.forEach(([name], index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.scenario = index;
    button.textContent = buttonLabel(project.id, index, name);
    paths.append(button);
  });
  bench.append(title, paths);
  project.querySelector(".project-heading").after(bench);
}

function openBench(button) {
  const project = button.closest(".project");
  const index = Number(button.dataset.scenario);
  const [name, description, route] = scenarios[project.id][index];
  const title = project.querySelector("h3").textContent.trim();
  const address = new URL(project.querySelector(".project-preview").href);
  const destination = route ? new URL(route, address) : address;
  if (!["http:", "https:"].includes(destination.protocol) ||
      !["broken157.github.io", "127.0.0.1", "localhost"].includes(destination.hostname)) return;

  const key = project.id + "/" + index;
  opened = { button, project, index, key };
  dialogTitle.textContent = title;
  scenarioTitle.textContent = name;
  instructions.textContent = description;
  external.href = destination.href;
  status.textContent = "";
  mark.textContent = visited.has(key) ? "Desmarcar percurso" : "Marcar como testado";

  const frame = document.createElement("iframe");
  frame.title = "Aplicativo " + title;
  frame.referrerPolicy = "no-referrer";
  frame.src = destination.href;
  viewport.replaceChildren(frame);
  dialog.showModal();
}

function markBench() {
  if (!opened) return;
  const { button, project, index, key } = opened;
  if (visited.has(key)) {
    visited.delete(key);
    status.textContent = "Marcação removida.";
  } else {
    visited.add(key);
    status.textContent = "Percurso marcado como testado nesta visita.";
  }
  mark.textContent = visited.has(key) ? "Desmarcar percurso" : "Marcar como testado";
  button.textContent = buttonLabel(project.id, index, scenarios[project.id][index][0]);
  button.classList.toggle("completed", visited.has(key));
}

if (typeof dialog?.showModal === "function") {
  explorer.querySelectorAll(".project").forEach(addBench);
  explorer.addEventListener("click", (event) => {
    const button = event.target.closest("[data-scenario]");
    if (button) openBench(button);
  });
  mark.addEventListener("click", markBench);
  dialog.addEventListener("close", () => {
    viewport.replaceChildren();
    if (opened?.button.isConnected) opened.button.focus();
    opened = null;
  });
}