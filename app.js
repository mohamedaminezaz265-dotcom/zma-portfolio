const projectList = document.querySelector("#project-grid");
const projectStatus = document.querySelector("#project-status");
const filterRoot = document.querySelector("#project-filters");
const projectDialog = document.querySelector("#project-dialog");
const dialogContent = document.querySelector("#dialog-content");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const route = document.querySelector("#route-progress");
const routeMarker = document.querySelector("#route-marker");
const sectionLinks = Array.from(document.querySelectorAll("[data-section]"));
const sections = ["home", "about", "skills", "projects", "contact"].map((id) => document.getElementById(id));
let projects = [];
let activeFilter = "All";
let dialogTrigger = null;
let revealObserver;
let scrollFrame = 0;

// Keep the shortcut clear of project content while Work is on screen.
const workShortcut = document.querySelector(".work-shortcut");
if (workShortcut && "IntersectionObserver" in window) {
  const workObserver = new IntersectionObserver(([entry]) => {
    workShortcut.hidden = entry.isIntersecting;
  });
  workObserver.observe(document.querySelector("#projects"));
}

function formatIndex(number) {
  return String(number).padStart(2, "0");
}

function updateProjectLabels() {
  const count = formatIndex(projects.length);
  document.querySelectorAll("[data-project-count]").forEach((label) => { label.textContent = count; });
  document.querySelectorAll("[data-project-range]").forEach((label) => {
    label.textContent = (projects.length ? "01" : "00") + "—" + count;
  });
}

document.querySelector("#year").textContent = new Date().getFullYear();

// Trace the index rail as the reader moves through the folio.
const desktopRail = window.matchMedia("(min-width: 900px)");
let routeLength = 0;
function measureRoute() {
  if (!desktopRail.matches) return;
  try {
    routeLength = route.getTotalLength();
    route.style.strokeDasharray = String(routeLength);
  } catch {
    routeLength = 0;
  }
}
measureRoute();

function updateReadingPosition() {
  scrollFrame = 0;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
  document.documentElement.style.setProperty("--reading-progress", String(progress));
  if (desktopRail.matches && routeLength) {
    route.style.strokeDashoffset = String(routeLength * (1 - progress));
    const point = route.getPointAtLength(routeLength * progress);
    routeMarker.setAttribute("cx", point.x);
    routeMarker.setAttribute("cy", point.y);
  }

  const readingLine = window.innerHeight * .38;
  let current = sections[0].id;
  sections.forEach((section) => {
    if (section.getBoundingClientRect().top <= readingLine) current = section.id;
  });
  if (progress >= .995) current = sections[sections.length - 1].id;
  sectionLinks.forEach((link) => {
    if (link.dataset.section === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

function requestPositionUpdate() {
  if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateReadingPosition);
}
window.addEventListener("scroll", requestPositionUpdate, { passive: true });
window.addEventListener("resize", () => {
  measureRoute();
  requestPositionUpdate();
});
updateReadingPosition();

function setupMotion() {
  if (revealObserver) revealObserver.disconnect();
  document.documentElement.classList.remove("motion-ready");
  if (motionPreference.matches || !("IntersectionObserver" in window)) return;
  document.documentElement.classList.add("motion-ready");
  revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: .1, rootMargin: "0px 0px -24px 0px" });
  observeReveals(document);
}

function observeReveals(root) {
  if (!revealObserver || motionPreference.matches) return;
  root.querySelectorAll(".reveal:not(.in-view)").forEach((element) => revealObserver.observe(element));
}

setupMotion();
motionPreference.addEventListener("change", setupMotion);

// The mobile index uses a real button and keeps the same section links as the rail.
const menuToggle = document.querySelector(".menu-toggle");
const mobileNav = document.querySelector("#mobile-nav");
function closeMenu() {
  menuToggle.setAttribute("aria-expanded", "false");
  mobileNav.classList.remove("is-open");
}
menuToggle.addEventListener("click", () => {
  const open = menuToggle.getAttribute("aria-expanded") !== "true";
  menuToggle.setAttribute("aria-expanded", String(open));
  mobileNav.classList.toggle("is-open", open);
});
mobileNav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
document.addEventListener("click", (event) => {
  if (!mobileNav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuToggle.focus();
  }
});

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Empty and invalid URLs never become links.
function projectUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function projectLinks(project, className) {
  const links = element("div", className);
  [["Live demo", project.liveUrl], ["GitHub", project.githubUrl]].forEach(([label, value]) => {
    const href = projectUrl(value);
    if (!href) return;
    const link = element("a", "project-action", label + " ↗");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    links.append(link);
  });
  return links;
}

function projectTags(project) {
  const tags = element("div", "project-tags");
  if (Array.isArray(project.tech)) {
    project.tech.filter((tag) => typeof tag === "string" && tag.trim()).forEach((tag) => {
      tags.append(element("span", "", tag));
    });
  }
  return tags;
}

function projectImage(project, className) {
  const frame = element("div", className);
  frame.dataset.project = project.id;
  const addArtwork = () => {
    // The privacy entry has no supplied image; this abstract illustration is decorative.
    const artwork = element("div", "redaction-art");
    artwork.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 4; i++) artwork.append(element("span"));
    frame.append(artwork);
  };
  if (typeof project.image === "string" && project.image.trim()) {
    const image = element("img");
    image.src = project.image;
    image.alt = typeof project.imageAlt === "string" ? project.imageAlt : "";
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => { image.remove(); addArtwork(); }, { once: true });
    frame.append(image);
  } else {
    addArtwork();
  }
  return frame;
}

function projectEntry(project) {
  const index = String(projects.indexOf(project) + 1).padStart(2, "0");
  const article = element("article", "project-entry reveal");
  const figure = element("figure", "project-visual");
  const image = projectImage(project, "project-image");
  image.append(element("span", "image-index", "FIG. " + index));
  figure.append(image, element("figcaption", "", "FIG. " + index + " / " + (project.category || "Project") + " study"));

  const copy = element("div", "project-copy");
  const meta = element("div", "project-meta");
  meta.append(element("span", "entry-number", "INDEX / " + index), element("span", "", project.category || "Project"));
  copy.append(meta, element("h3", "", project.name));
  if (project.subtitle) copy.append(element("p", "project-subtitle", project.subtitle));
  if (project.description) copy.append(element("p", "project-description", project.description));
  copy.append(projectTags(project));

  const actions = element("div", "project-actions");
  const open = element("button", "project-action", "Read project file ↗");
  open.type = "button";
  open.setAttribute("aria-label", "Read project file: " + project.name);
  open.addEventListener("click", () => openProject(project, open));
  actions.append(open);
  const links = projectLinks(project, "project-actions");
  while (links.firstChild) actions.append(links.firstChild);
  copy.append(actions);
  if (project.note) copy.append(element("p", "project-note", project.note));
  article.append(figure, copy);
  return article;
}

function renderProjects() {
  const visible = projects.filter((project) => activeFilter === "All" || project.category === activeFilter);
  projectList.replaceChildren(...visible.map(projectEntry));
  projectStatus.textContent = formatIndex(visible.length) + " entries / " + (activeFilter === "All" ? "All collections" : activeFilter);
  observeReveals(projectList);
  requestPositionUpdate();
}

function renderFilters() {
  const categories = ["All", ...new Set(projects.map((project) => project.category).filter((category) => typeof category === "string" && category.trim()))];
  filterRoot.replaceChildren();
  categories.forEach((category) => {
    const button = element("button", "filter-button", category);
    button.type = "button";
    button.setAttribute("aria-pressed", String(category === activeFilter));
    button.addEventListener("click", () => {
      activeFilter = category;
      filterRoot.querySelectorAll("button").forEach((filter) => {
        filter.setAttribute("aria-pressed", String(filter.textContent === activeFilter));
      });
      renderProjects();
    });
    filterRoot.append(button);
  });
}

function openProject(project, trigger) {
  dialogTrigger = trigger;
  const image = projectImage(project, "dialog-image");
  const meta = element("p", "dialog-meta", "INDEX / " + String(projects.indexOf(project) + 1).padStart(2, "0") + " · " + (project.category || "Project"));
  const title = element("h2", "", project.name);
  title.id = "dialog-title";
  const links = projectLinks(project, "dialog-links");
  dialogContent.replaceChildren(image, meta, title);
  if (project.subtitle) dialogContent.append(element("p", "project-subtitle", project.subtitle));
  if (project.description) dialogContent.append(element("p", "", project.description));
  if (project.detail) dialogContent.append(element("p", "", project.detail));
  dialogContent.append(projectTags(project), links);
  projectDialog.showModal();
  projectDialog.scrollTop = 0;
  projectDialog.querySelector(".dialog-close").focus();
}

projectDialog.querySelector(".dialog-close").addEventListener("click", () => projectDialog.close());
projectDialog.addEventListener("click", (event) => {
  if (event.target === projectDialog) projectDialog.close();
});
projectDialog.addEventListener("close", () => {
  if (dialogTrigger && dialogTrigger.isConnected) dialogTrigger.focus();
});

fetch("data/projets.json", { cache: "no-cache" })
  .then((response) => {
    if (!response.ok) throw new Error("Could not load project index");
    return response.json();
  })
  .then((data) => {
    if (!Array.isArray(data)) throw new Error("Invalid project index");
    projects = data.filter((project) => project && project.active === true && typeof project.name === "string");
    updateProjectLabels();
    renderFilters();
    renderProjects();
  })
  .catch(() => {
    projectList.replaceChildren();
    projectStatus.textContent = "The project index could not be loaded. Please refresh to try again.";
  });
