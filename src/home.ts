import { renderCv } from "./apps/cv";
import { workArchiveFolders, type WorkArchiveFolder } from "./apps/workArchive/folders";
import { portfolio, type Project } from "./config/portfolio";
import { createDefaultHitCounterStore, hitEvent, type HitCounterState } from "./os/hitCounter";
import { createVisitorPanel, noteVisit } from "./os/visitorGlobe";

const sections = [
  ["about", "About Me", "info"],
  ["news", "News", "note"],
  ["publications", "Conference", "text"],
  ["awards", "Awards", "paint"],
  ["projects", "Projects", "directory"],
  ["study", "Study", "help"],
  ["education", "Education", "start"],
  ["experience", "Experience", "briefcase"],
] as const;

type SectionId = (typeof sections)[number][0];

const newestFirst = (a: Project, b: Project) => b.completedAt.localeCompare(a.completedAt);
const awarded = () => portfolio.projects.filter((item) => item.awardLabel).sort(newestFirst);

function archived(...folderIds: string[]): Project[] {
  const ids: string[] = [];
  const collect = (folders: WorkArchiveFolder[], inside: boolean) => folders.forEach((folder) => {
    const match = inside || folderIds.includes(folder.id);
    if (match) ids.push(...folder.projectIds);
    collect(folder.folders ?? [], match);
  });
  collect(workArchiveFolders, false);
  return portfolio.projects.filter((item) => ids.includes(item.id)).sort(newestFirst);
}

export function homeSectionId(hash: string): SectionId | null {
  const requested = hash.replace(/^#\/?/, "");
  return sections.find(([id]) => id === requested)?.[0] ?? null;
}

// A section counts as visited for the visitor log once it has stayed current for a moment.
let sectionVisitTimer: number | undefined;

export function setActiveSection(home: HTMLElement, id: string): void {
  home.querySelectorAll<HTMLAnchorElement>("[data-home-link]").forEach((anchor) => {
    if (anchor.dataset.homeLink !== id) return anchor.removeAttribute("aria-current");
    if (anchor.hasAttribute("aria-current")) return;
    anchor.setAttribute("aria-current", "location");
    window.clearTimeout(sectionVisitTimer);
    sectionVisitTimer = window.setTimeout(() => {
      if (!home.hidden && anchor.hasAttribute("aria-current")) noteVisit(anchor.textContent ?? id);
    }, 1500);
    const nav = anchor.parentElement!;
    if (nav.scrollWidth <= nav.clientWidth) return;
    const offset = anchor.getBoundingClientRect().left - nav.getBoundingClientRect().left;
    nav.scrollTo({ left: nav.scrollLeft + offset - (nav.clientWidth - anchor.offsetWidth) / 2 });
  });
  const title = sections.find(([sectionId]) => sectionId === id)?.[1];
  const label = home.querySelector(".home-document-label");
  if (label && title) label.textContent = `${portfolio.name} — ${title}`;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function link(text: string, href: string, className = ""): HTMLAnchorElement {
  const node = el("a", className, text);
  node.href = href;
  if (/^https?:/.test(href)) {
    node.target = "_blank";
    node.rel = "noopener noreferrer";
  }
  return node;
}

function icon(name: string): HTMLImageElement {
  const image = el("img", "home-icon");
  image.src = `/icons/${name}.png`;
  image.alt = "";
  return image;
}

function section(content: HTMLElement, id: SectionId): HTMLElement {
  const [, title, iconName] = sections.find(([sectionId]) => sectionId === id)!;
  const node = el("section", "home-section");
  node.id = id;
  node.dataset.homeSection = id;
  const heading = el("h2");
  heading.append(icon(iconName), document.createTextNode(title));
  node.append(heading);
  content.append(node);
  return node;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function awardName(label: string): string {
  return label.split(" · ")[0];
}

function awardTierMap(): Map<string, "grand" | "excellence" | "merit" | "paper"> {
  const map = new Map<string, "grand" | "excellence" | "merit" | "paper">();
  awarded().forEach((item) => {
    if (!item.awardLabel) return;
    map.set(awardName(item.awardLabel), item.awardTier ?? "paper");
  });
  return map;
}

interface Row {
  date: string;
  body: (Node | string)[];
}

function rows(items: Row[]): HTMLUListElement {
  const list = el("ul", "home-rows");
  items.forEach(({ date, body }) => {
    const item = el("li");
    const main = el("div", "home-rows__body");
    main.append(...body);
    item.append(el("span", "home-date", date), main);
    list.append(item);
  });
  return list;
}

function titled(title: string, sub?: string): HTMLElement[] {
  const heading = el("strong");
  title.split(/(\S*·\S*)/).forEach((part, index) => heading.append(index % 2 ? el("span", "home-nowrap", part) : part));
  return sub ? [heading, el("span", "home-rows__sub", sub)] : [heading];
}

function authorLine(authors: string): HTMLElement {
  const line = el("p");
  authors.split(portfolio.name).forEach((part, index) => {
    if (index > 0) line.append(el("strong", "", portfolio.name));
    line.append(part);
  });
  return line;
}

function conferenceName(project: Project, includeAcronym = false): string | undefined {
  const full = project.status?.replace(/^(Presented|Accepted) at (the )?/, "").replace(/ · .*$/, "");
  return includeAcronym ? full : full?.replace(/ \([^)]*\)$/, "");
}

function publication(project: Project): HTMLElement {
  const paper = el("article", "home-paper");
  paper.append(el("span", "home-paper__venue", project.venue ?? ""));
  const copy = el("div", "home-paper__copy");
  copy.append(el("h3", "", project.title));
  if (project.authors) copy.append(authorLine(project.authors));
  const conference = conferenceName(project);
  if (conference) copy.append(el("p", "home-paper__venue-name", conference));
  paper.append(copy);
  return paper;
}

export function achievementCounts(): { label: string; count: number }[] {
  return [
    { label: "Conference", count: portfolio.projects.filter((item) => item.venue).length },
    { label: "Awards", count: awarded().length },
    { label: "Projects", count: archived("industry-projects").length },
  ];
}

function createStats(): HTMLElement {
  const stats = el("div", "home-stats");
  achievementCounts().forEach(({ label, count }) => {
    const stat = el("div", "home-stat");
    stat.append(el("span", "", label), el("strong", "home-stat__screen", count ? String(count) : "—"));
    stats.append(stat);
  });
  return stats;
}

function hitLine(): HTMLLIElement {
  const store = createDefaultHitCounterStore();
  const item = el("li");
  const button = el("button", "home-hit");
  const label = el("span", "home-hit__label", "Hits —");
  button.type = "button";
  button.disabled = true;
  button.append(icon("hit"), label);
  const render = (state: HitCounterState) => {
    label.textContent = `Hits ${state.count}`;
    button.disabled = state.hasHit;
    button.title = state.hasHit ? "" : "Leave a hit";
    button.classList.toggle("is-hit", state.hasHit);
  };
  void store.read().then(render, () => undefined);
  window.addEventListener(hitEvent, (event) => render((event as CustomEvent<HitCounterState>).detail));
  button.addEventListener("click", () => {
    button.disabled = true;
    void store.leaveHit().then((state) => window.dispatchEvent(new CustomEvent(hitEvent, { detail: state })), () => undefined);
  });
  item.append(button);
  return item;
}

function cvLine(onOpen: () => void): HTMLLIElement {
  const item = el("li");
  const button = el("button", "home-hit home-cv-trigger");
  button.type = "button";
  button.append(icon("text"), el("span", "home-hit__label", "CV"));
  button.addEventListener("click", onOpen);
  item.append(button);
  return item;
}

function createCvModal(): { modal: HTMLDivElement; open: () => void } {
  const modal = el("div", "home-modal");
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "CV.pdf");
  modal.hidden = true;

  const win = el("div", "home-modal__window raised");
  const titlebar = el("div", "home-panel-title home-modal__titlebar");
  const titleGroup = el("div", "home-modal__title");
  titleGroup.append(icon("text"), el("span", "", "CV.pdf"));
  const closeBtn = el("button", "home-modal__close classic-button raised", "×");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Close CV");
  titlebar.append(titleGroup, closeBtn);

  const body = el("div", "home-modal__body");
  let mounted = false;

  const close = () => {
    modal.hidden = true;
  };
  const open = () => {
    if (!mounted) {
      body.append(renderCv());
      mounted = true;
    }
    modal.hidden = false;
    noteVisit("CV.pdf");
    closeBtn.focus();
  };

  closeBtn.addEventListener("click", close);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) close();
  });

  win.append(titlebar, body);
  modal.append(win);
  return { modal, open };
}

function createSidebar(onOpenCv: () => void): HTMLElement {
  const sidebar = el("aside", "home-sidebar");
  const title = el("div", "home-panel-title", "Profile");
  title.prepend(icon("info"));
  const photo = el("img", "home-profile-photo");
  photo.src = "/assets/about/mingyun-kang.jpg";
  photo.alt = portfolio.name;
  const contacts = el("ul", "home-profile-contacts");
  ([
    ["world", document.createTextNode("Busan, Korea")],
    ["mail", link("Email", `mailto:${portfolio.email}`)],
    ["bash", link("GitHub", portfolio.github)],
  ] as const).forEach(([iconName, content]) => {
    const item = el("li");
    item.append(icon(iconName), content);
    contacts.append(item);
  });
  contacts.append(cvLine(onOpenCv), hitLine());
  sidebar.append(
    title,
    photo,
    el("p", "home-profile-name", portfolio.name),
    el("p", "home-profile-school", "Pusan National University"),
    el("p", "home-profile-role", "Master's student, Industrial Data Engineering"),
    contacts,
    createStats(),
  );
  return sidebar;
}

// The left column stays sticky; when it is taller than the window it sticks by its bottom edge instead.
function createAside(onOpenCv: () => void): HTMLElement {
  const aside = el("div", "home-aside");
  aside.append(createSidebar(onOpenCv), createVisitorPanel());
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => aside.style.setProperty("--aside-height", `${aside.offsetHeight}px`)).observe(aside);
  }
  return aside;
}

function createHeader(): HTMLElement {
  const header = el("header", "home-header");
  const inner = el("div", "home-header__inner");
  const brand = link(portfolio.name, "#home", "home-brand");
  brand.prepend(icon("start"));
  const nav = el("nav", "home-nav");
  nav.setAttribute("aria-label", "Sections");
  sections.forEach(([id, title]) => {
    const anchor = link(title, `#/${id}`);
    anchor.dataset.homeLink = id;
    nav.append(anchor);
  });
  const desktop = link("Desktop", "#desktop", "home-desktop-link classic-button raised");
  desktop.prepend(icon("update"));
  inner.append(brand, nav, desktop);
  header.append(inner);
  return header;
}

function createContent(): HTMLElement {
  const content = el("main", "home-content");
  const documentTitle = el("div", "home-panel-title home-document-title");
  documentTitle.append(icon("text"), el("span", "home-document-label"));
  content.append(documentTitle);

  const about = section(content, "about");
  const [beforeLab, afterLab] = portfolio.introduction.join(" ").split("BAE LAB");
  const introduction = el("p");
  introduction.append(beforeLab, link("BAE LAB", portfolio.labUrl), afterLab);
  const interests = el("ul");
  portfolio.interests.forEach((interest) => interests.append(el("li", "", interest)));
  about.append(
    el("p", "home-greeting", `Hi! 👋 I'm ${portfolio.name}.`),
    introduction,
    el("h3", "home-subheading", "🔬 Research Interests"),
    interests,
  );

  const news = section(content, "news");
  const tierByLabel = awardTierMap();
  const awardLabels = [...new Set(awarded().map((item) => awardName(item.awardLabel!)))].sort(
    (a, b) => b.length - a.length,
  );
  const awardPattern = new RegExp(`(${awardLabels.map(escapeRegExp).join("|")})`);
  news.append(rows(portfolio.news.slice(0, 5).map((item) => ({
    date: item.date,
    body: item.text.split(awardPattern).map((part, index) =>
      index % 2 ? el("span", `home-award home-award--${tierByLabel.get(part) ?? "paper"}`, part) : part),
  }))));

  const publications = section(content, "publications");
  portfolio.projects.filter((item) => item.venue).sort(newestFirst)
    .forEach((item) => publications.append(publication(item)));

  const awards = section(content, "awards");
  awards.append(rows(awarded().map((item) => {
    const label = item.awardLabel!;
    const sub = el("span", "home-rows__sub");
    const [name, rank] = label.split(" · ");
    sub.append(el("span", `home-award home-award--${item.awardTier ?? "paper"}`, name));
    if (rank) sub.append(` · ${rank}`);
    return {
      date: item.completedAt,
      body: [...titled(item.venue ? (conferenceName(item, true) ?? item.venue) : item.title), sub],
    };
  })));

  const projects = section(content, "projects");
  projects.append(rows(archived("industry-projects").map((item) => ({
    date: item.period,
    body: titled(item.title, item.partner),
  }))));

  const study = section(content, "study");
  study.append(rows(archived("newcomer-study").map((item) => ({ date: item.period, body: titled(item.title, item.description) }))));

  const education = section(content, "education");
  education.append(rows(portfolio.education.map((item) => ({ date: item.period, body: titled(item.degree, item.school) }))));

  const experience = section(content, "experience");
  experience.append(rows(portfolio.experience.map((item) => ({ date: item.period, body: titled(item.organization, item.role) }))));

  return content;
}

function trackActiveSection(home: HTMLElement): void {
  let queued = false;
  const update = () => {
    queued = false;
    if (home.hidden) return;
    const frames = [...home.querySelectorAll<HTMLElement>("[data-home-section]")];
    const header = home.querySelector<HTMLElement>(".home-header");
    const line = (header?.offsetHeight ?? 0) + 40;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    const current = atBottom
      ? frames[frames.length - 1]
      : frames.filter((frame) => frame.getBoundingClientRect().top <= line).pop() ?? frames[0];
    if (current) setActiveSection(home, current.dataset.homeSection!);
  };
  window.addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }, { passive: true });
}

export function createHome(): HTMLElement {
  const home = el("div", "portfolio-home");
  home.id = "home";
  const cvModal = createCvModal();
  const layout = el("div", "home-layout");
  layout.append(createAside(cvModal.open), createContent());
  const footer = el("footer", "home-footer");
  footer.textContent = `${portfolio.name} · ${portfolio.email}`;
  home.append(createHeader(), layout, footer, cvModal.modal);
  setActiveSection(home, homeSectionId(window.location.hash) ?? "about");
  trackActiveSection(home);
  return home;
}
