import { portfolio } from "../../config/portfolio";
import { appShell, element, externalLink, menuBar } from "../shared/dom";

const projectById = (id: string) => {
  const project = portfolio.projects.find((item) => item.id === id);
  if (!project) throw new Error(`Missing CV project: ${id}`);
  return project;
};

const conferenceIds = ["pact", "aspai-pachita"];
const awardIds = [
  "oibc-solar",
  "veterans-hospital-analysis",
  "minimum-wage-impact-analysis",
  "wind-power",
  "pressure-index",
  "family-policy",
];
const projectIds = ["review-sentiment-dashboard", "ai-work-instruction", "k-recipe2vec"];

function appendAuthors(parent: HTMLElement, authors: string): void {
  const container = element("span", "resume-entry__authors");
  const target = portfolio.name;
  let cursor = 0;

  while (cursor < authors.length) {
    const matchIndex = authors.indexOf(target, cursor);
    if (matchIndex === -1) {
      container.append(document.createTextNode(authors.slice(cursor)));
      break;
    }
    if (matchIndex > cursor) {
      container.append(document.createTextNode(authors.slice(cursor, matchIndex)));
    }
    container.append(element("strong", undefined, target));
    cursor = matchIndex + target.length;
  }

  parent.append(container);
}

function appendStatus(parent: HTMLElement, status: string): void {
  const container = element("span", "resume-entry__status");
  const separator = " · ";
  const splitIndex = status.lastIndexOf(separator);

  if (splitIndex !== -1) {
    const venuePart = status.slice(0, splitIndex);
    const awardPart = status.slice(splitIndex + separator.length);
    container.append(
      element("span", "resume-entry__venue", venuePart),
      document.createTextNode(separator),
      element("span", "resume-entry__award", awardPart),
    );
  } else {
    container.textContent = status;
  }

  parent.append(container);
}

function appendResearchRow(page: HTMLElement, projectId: string): void {
  const project = projectById(projectId);
  const row = element("div", "resume-entry");
  const main = element("div", "resume-entry__main");
  main.append(element("strong", "resume-entry__title", project.title));
  if (project.authors) appendAuthors(main, project.authors);
  if (project.status) appendStatus(main, project.status);
  row.append(main, element("time", undefined, project.completedAt));
  page.append(row);
}

function appendAwardRow(page: HTMLElement, projectId: string): void {
  const project = projectById(projectId);
  const row = element("div", "resume-entry resume-entry--award");
  const main = element("div", "resume-entry__main");
  main.append(element("strong", "resume-entry__title", project.title));
  if (project.awardLabel) {
    main.append(
      element("span", `resume-award-label resume-award-label--${project.awardTier ?? "merit"}`, project.awardLabel),
    );
  }
  row.append(main, element("time", undefined, project.completedAt));
  page.append(row);
}

function appendProjectRow(page: HTMLElement, projectId: string): void {
  const project = projectById(projectId);
  const row = element("div", "resume-entry");
  const main = element("div", "resume-entry__main");
  main.append(element("strong", "resume-entry__title", project.title));
  if (project.partner) main.append(element("span", "resume-entry__sub", project.partner));
  row.append(main, element("time", undefined, project.period));
  page.append(row);
}

export function renderCv(): HTMLElement {
  const app = appShell("resume-app");
  const toolbar = element("div", "resume-toolbar");
  const printButton = element("button", "classic-button raised", "Print…");
  printButton.type = "button";
  printButton.addEventListener("click", () => window.print());
  toolbar.append(printButton, element("span", undefined, "CV Preview · Updated 2026.12"));

  const page = element("article", "resume-page sunken");
  const header = element("header", "resume-header");
  header.append(element("h1", undefined, portfolio.name), element("p", "resume-role", portfolio.role));
  const headerContact = element("p", "resume-header-contact");
  headerContact.append(
    document.createTextNode(`${portfolio.location} · `),
    externalLink(portfolio.email, `mailto:${portfolio.email}`),
    document.createTextNode(` · ${portfolio.phone} · `),
    externalLink("github.com/nneans", portfolio.github),
  );
  header.append(headerContact);
  page.append(header);

  const profileCopy = element("p", "resume-profile", portfolio.introduction.join(" "));
  const interestsCopy = element("p", "resume-interests");
  interestsCopy.append(
    element("strong", "resume-interests__label", "Research Interests"),
    document.createTextNode(`: ${portfolio.interests.join(" · ")}`),
  );
  page.append(element("h2", undefined, "Profile"), profileCopy, interestsCopy);

  page.append(element("h2", undefined, "Education"));
  portfolio.education.forEach((education) => {
    const row = element("div", "resume-entry");
    const main = element("div", "resume-entry__main");
    main.append(
      element("strong", "resume-entry__title", education.degree),
      element("span", "resume-entry__sub", education.school),
    );
    row.append(main, element("time", undefined, education.period));
    page.append(row);
  });

  page.append(element("h2", undefined, "Conference"));
  conferenceIds.forEach((id) => appendResearchRow(page, id));

  page.append(element("h2", undefined, "Awards"));
  awardIds.forEach((id) => appendAwardRow(page, id));

  page.append(element("h2", undefined, "Projects"));
  projectIds.forEach((id) => appendProjectRow(page, id));

  page.append(element("h2", undefined, "Experience"));
  portfolio.experience.forEach((experience) => {
    const row = element("div", "resume-entry");
    const main = element("div", "resume-entry__main");
    main.append(
      element("strong", "resume-entry__title", experience.role),
      element("span", "resume-entry__sub", experience.organization),
    );
    row.append(main, element("time", undefined, experience.period));
    page.append(row);
  });

  app.append(menuBar(["File", "View", "Document", "Help"]), toolbar, page);
  return app;
}
