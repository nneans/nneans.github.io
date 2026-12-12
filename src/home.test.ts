
import { afterEach, expect, it } from "vitest";
import { portfolio } from "./config/portfolio";
import { achievementCounts, createHome, homeSectionId, setActiveSection } from "./home";

afterEach(() => window.history.replaceState(null, "", "/"));

const sectionIds = (home: HTMLElement) =>
  [...home.querySelectorAll<HTMLElement>("[data-home-section]")].map((section) => section.dataset.homeSection);

it("shows every section on one page, each with a matching navigation link", () => {
  const home = createHome();
  const links = [...home.querySelectorAll<HTMLAnchorElement>("[data-home-link]")];
  expect(sectionIds(home)).toEqual(["about", "news", "publications", "awards", "projects", "study", "education", "experience"]);
  expect(links.map((anchor) => anchor.dataset.homeLink)).toEqual(sectionIds(home));
  expect(home.querySelectorAll("[data-home-section][hidden]")).toHaveLength(0);
  links.forEach((anchor) => expect(homeSectionId(anchor.hash)).toBe(anchor.dataset.homeLink));
});

it("marks exactly one navigation link as the current section", () => {
  window.history.replaceState(null, "", "/#/publications");
  const home = createHome();
  expect(home.querySelector("[aria-current]")?.getAttribute("href")).toBe("#/publications");
  setActiveSection(home, "news");
  expect(home.querySelectorAll("[aria-current]")).toHaveLength(1);
  expect(home.querySelector("[aria-current]")?.getAttribute("href")).toBe("#/news");
});

it("treats the brand link and unknown hashes as the top of the page", () => {
  expect(homeSectionId("#home")).toBeNull();
  expect(homeSectionId("#/unknown")).toBeNull();
  expect(homeSectionId("")).toBeNull();
});

it("shows each conference paper with its venue, newest first", () => {
  const papers = [...createHome().querySelectorAll(".home-paper")];
  const published = portfolio.projects.filter((item) => item.venue);
  expect(papers).toHaveLength(published.length);
  expect(papers.map((paper) => paper.querySelector("h3")?.textContent)).toEqual(
    [...published].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).map((item) => item.title),
  );
  papers.forEach((paper) => {
    expect(paper.querySelector("img")).toBeNull();
    expect(paper.querySelector(".home-paper__venue")?.textContent).toMatch(/ 2026$/);
  });
});

it("splits awards, industry projects and study material into separate sections", () => {
  const home = createHome();
  const titlesIn = (id: string) => [...home.querySelectorAll(`#${id} .home-rows__body > strong`)].map((node) => node.textContent);
  expect(titlesIn("study")).toContain("Data-Aware LSTM for Predictive Process Monitoring");
  expect(titlesIn("projects")).not.toContain("Data-Aware LSTM for Predictive Process Monitoring");
  const awardEntries = [...home.querySelectorAll("#awards .home-rows__sub")].map((node) => node.textContent);
  expect(awardEntries).toContain("Korea East-West Power President's Award · Top 15");
  expect(awardEntries).toContain("Best Presentation Award");
  expect(awardEntries).toContain("Best Paper Runner-up Award");
  expect(awardEntries.some((title) => title?.startsWith("PaCT: Patch-Based"))).toBe(false);
  expect(awardEntries.some((title) => title?.startsWith("BBOBBO"))).toBe(false);
  expect(home.querySelector("#awards .home-award--grand")).not.toBeNull();
  expect(home.querySelector("#awards .home-award--excellence")).not.toBeNull();
  expect(home.querySelector("#awards .home-award--merit")).not.toBeNull();
  expect(home.querySelector("#awards .home-award--paper")).not.toBeNull();
  expect(titlesIn("awards")).toContain(
    "20th International Conference on Innovative Computing, Information and Control (ICICIC 2026)",
  );
  expect(titlesIn("awards")).toContain(
    "2nd Asia-Pacific Symposium on Process and Artificial Intelligence (ASPAI 2026)",
  );
  expect(titlesIn("projects")).toEqual([
    "Automated E-Commerce Review Collection & AI Sentiment Category Classification Dashboard",
    "AI Motion Analysis-Based Shop-Floor Standard Work Instruction System",
    "Quantitative Analysis of Korean Recipes & AI-Based Flavor Module Structuring",
  ]);
  expect(home.querySelector("#projects")?.textContent).toContain("GOMOTEC Co., Ltd.");
  ["awards", "projects", "study"].forEach((id) => expect(home.querySelectorAll(`#${id} a`)).toHaveLength(0));
  expect(home.querySelectorAll("#news li")).toHaveLength(Math.min(5, portfolio.news.length));
  expect(home.querySelector("#news li")?.textContent).toContain(portfolio.news[0].text);
});

it("shows achievement counts in the sidebar", () => {
  expect(achievementCounts().map(({ label, count }) => [label, count])).toEqual([
    ["Conference", 2],
    ["Awards", 8],
    ["Projects", 3],
  ]);
  const stats = [...createHome().querySelectorAll(".home-sidebar .home-stat")];
  expect(stats.map((stat) => stat.textContent)).toEqual(["Conference2", "Awards8", "Projects3"]);
  expect(createHome().querySelectorAll(".home-sidebar .home-stats a")).toHaveLength(0);
});

it("opens and closes the CV modal directly from the home sidebar", () => {
  const home = createHome();
  const modal = home.querySelector<HTMLElement>(".home-modal")!;
  const trigger = home.querySelector<HTMLButtonElement>(".home-cv-trigger")!;
  const close = home.querySelector<HTMLButtonElement>(".home-modal__close")!;

  expect(modal.hidden).toBe(true);
  trigger.click();
  expect(modal.hidden).toBe(false);
  expect(modal.querySelector(".resume-page")).not.toBeNull();
  expect(window.location.hash).toBe("");
  close.click();
  expect(modal.hidden).toBe(true);
});
