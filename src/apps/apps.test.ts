
import { afterEach, describe, expect, it } from "vitest";
import { desktopItems } from "../config/desktop";
import { appCatalog } from "./catalog";
import { apps } from "./registry";
import { renderAbout } from "./about";
import { renderClippyHelp } from "./clippyHelp";
import { renderCv } from "./cv";
import { renderKidPix } from "./kidPix";
import { renderNapster } from "./napster";
import { renderNostalgiaMoments } from "./nostalgiaMoments";
import { renderPopCultureQuiz } from "./popCultureQuiz";
import { renderTimeTravel } from "./timeTravel";
import { renderWorkArchive } from "./workArchive";

const testStorageData = new Map<string, string>();
const testStorage: Storage = {
  get length() {
    return testStorageData.size;
  },
  clear: () => testStorageData.clear(),
  getItem: (key) => testStorageData.get(key) ?? null,
  key: (index) => [...testStorageData.keys()][index] ?? null,
  removeItem: (key) => testStorageData.delete(key),
  setItem: (key, value) => testStorageData.set(key, String(value)),
};
Object.defineProperty(window, "localStorage", { configurable: true, value: testStorage });

afterEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
});

describe("interactive application registry", () => {
  it("maps every desktop item to the matching app catalog entry", () => {
    expect(new Set(desktopItems.map((item) => item.appId)).size).toBe(desktopItems.length);
    desktopItems.forEach((item) => {
      const metadata = appCatalog[item.appId];
      expect(apps[item.appId]).toBeDefined();
      expect(item.label).toBe(metadata.desktopLabel);
      expect(item.icon).toBe(metadata.icon);
    });
  });

  it("renders every registered application without an exception", () => {
    const rendered = Object.values(apps).map((definition) => definition.render());
    expect(rendered).toHaveLength(19);
    rendered.forEach((app) => app.dispatchEvent(new CustomEvent("app:dispose")));
  });

  it("renders the About Me portrait, education, and introduction", () => {
    const app = renderAbout();
    expect(app.querySelector<HTMLImageElement>(".about-photo-frame img")?.src).toContain(
      "/assets/about/mingyun-kang.jpg",
    );
    expect([...app.querySelectorAll(".about-education__item time")].map((item) => item.textContent)).toEqual([
      "2022.03–2026.08",
      "2026.08–Present",
    ]);
    expect(app.querySelector(".about-copy")?.textContent).toContain("HI👋👋, I'm Mingyun Kang.");
  });

  it("renders the research CV with conference papers and awards", () => {
    const app = renderCv();
    expect([...app.querySelectorAll("h2")].map((heading) => heading.textContent)).toEqual([
      "Profile",
      "Education",
      "Conference",
      "Awards",
      "Projects",
      "Experience",
    ]);
    expect(app.textContent).toContain("Presented at the 20th International Conference on Innovative Computing, Information and Control (ICICIC 2026)");
    expect(app.textContent).toContain("ASPAI 2026");
    expect(app.textContent).toContain("Best Paper Runner-up Award");
    expect(app.querySelector(".resume-header")).not.toBeNull();
    expect(app.querySelector(".resume-interests")?.textContent).toContain("Process Mining · Time Series Forecasting");
    expect([...app.querySelectorAll(".resume-entry__authors strong")].map((author) => author.textContent)).toEqual([
      "Mingyun Kang",
      "Mingyun Kang",
    ]);
    expect(app.querySelectorAll(".resume-entry--award")).toHaveLength(6);
    expect(app.querySelector(".resume-entry__note")).toBeNull();
    expect(app.textContent).not.toContain("Does a Minimum Wage Increase Promise a Better Tomorrow?");
    expect([...app.querySelectorAll(".resume-award-label")].map((label) => label.textContent)).toEqual([
      "POSTECH OIBC Director's Award · Top 3",
      "Minister of Patriots and Veterans Affairs Award · Top 5",
      "SNU KOSSDA Director's Award · Top 7",
      "Korea East-West Power President's Award · Top 15",
      "PNU Industrial Mathematics Center Director's Award · Top 3",
      "Korea Institute for Healthy Family President's Award · Top 7",
    ]);
  });

  it("paints a Kid Pix cell with the selected color", () => {
    const app = renderKidPix();
    document.body.append(app);
    const red = [...app.querySelectorAll<HTMLButtonElement>(".kidpix-color")].find((button) => button.title === "#ff0000");
    const cell = app.querySelector<HTMLElement>(".pixel-cell");
    red?.click();
    cell?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 }));
    expect(cell?.style.background).toBe("#ff0000");
    app.dispatchEvent(new CustomEvent("app:dispose"));
  });

  it("scores the first pop-culture answer and advances", () => {
    const app = renderPopCultureQuiz();
    const firstAnswer = app.querySelector<HTMLButtonElement>(".quiz-options button");
    firstAnswer?.click();
    expect(app.querySelector(".quiz-answer")?.textContent).toBe("Correct!");
    const next = [...app.querySelectorAll<HTMLButtonElement>(".quiz-options button")].at(-1);
    next?.click();
    expect(app.querySelector(".quiz-progress")?.textContent).toContain("Question 2");
  });

  it("cycles through Clippy help tips", () => {
    const app = renderClippyHelp();
    expect(app.querySelector(".app-status")?.textContent).toBe("Tip 1 of 6");
    app.querySelector<HTMLButtonElement>(".assistant-bubble button")?.click();
    expect(app.querySelector(".app-status")?.textContent).toBe("Tip 2 of 6");
    expect(app.querySelector(".assistant-bubble p")?.textContent).toContain("Double-click");
  });

  it("renders the retro Nostalgia video playlist and controls", () => {
    const app = renderNostalgiaMoments();
    expect(app.querySelectorAll(".nostalgia-list-item")).toHaveLength(2);
    expect(app.querySelector(".nostalgia-now-playing")?.textContent).toContain("살자 제발");
    expect(app.querySelector<HTMLVideoElement>("video")?.controls).toBe(false);
    expect(app.querySelector(".app-status")?.textContent).toContain("1 of 2");
    app.querySelector<HTMLButtonElement>('[aria-label="Next video"]')?.click();
    expect(app.querySelector(".nostalgia-now-playing")?.textContent).toContain("살자 제발 2");
    expect(app.querySelector(".app-status")?.textContent).toContain("2 of 2");
  });

  it("keeps the Napster player fixed while only the song list scrolls", () => {
    const app = renderNapster();

    expect(app.querySelector(".napster-now-playing")).not.toBeNull();
    expect(app.querySelectorAll(".napster-track-item")).toHaveLength(8);
    expect(app.querySelector(".napster-track-item:last-child")?.textContent).toContain("7Mondays");
    expect(app.querySelector(".napster-track-list")).not.toBeNull();
    expect(app.querySelector("iframe")).toBeNull();
    expect(app.querySelector(".napster-track-item.is-selected")?.textContent).toContain("Silence");
    expect(app.querySelector(".napster-playlist-title")?.textContent).toBe("Cree-pung");
    expect(app.querySelector(".napster-preview-note")).toBeNull();
    expect(app.querySelector<HTMLInputElement>(".napster-seek")?.value).toBe("0");
    expect(app.querySelectorAll(".napster-controls button")).toHaveLength(3);
    app.dispatchEvent(new CustomEvent("app:dispose"));
  });

  it("opens the year-grouped Time Travel photo gallery", () => {
    const app = renderTimeTravel();
    expect([...app.querySelectorAll(".time-travel-year-heading > span")].map((heading) => heading.textContent)).toEqual([
      "2026",
      "2025",
    ]);
    expect(app.querySelectorAll(".time-travel-gallery-card")).toHaveLength(42);
    expect(app.querySelectorAll(".time-travel-gallery-card--wide")).toHaveLength(13);
    expect(app.querySelectorAll(".time-travel-gallery-card--large")).toHaveLength(1);
    expect(app.querySelectorAll(".time-travel-gallery-card--tall")).toHaveLength(26);
    expect(
      [...app.querySelectorAll<HTMLElement>(".time-travel-year-section:first-child .time-travel-photo-row:first-child .time-travel-gallery-card")]
        .map((card) => card.dataset.entryId),
    ).toEqual(["icicic-2026", "icicic-2026", "fukuoka-2026"]);
    expect(
      [...app.querySelectorAll<HTMLElement>(".time-travel-year-section:first-child .time-travel-photo-row:nth-child(2) .time-travel-gallery-card")]
        .map((card) => card.dataset.entryId),
    ).toEqual(["fukuoka-2026", "fukuoka-2026", "fukuoka-2026"]);
    expect(
      [...app.querySelectorAll<HTMLElement>(".time-travel-year-section:first-child .time-travel-photo-row:nth-child(3) .time-travel-gallery-card")]
        .map((card) => card.dataset.entryId),
    ).toEqual(["fukuoka-2026", "veterans-data-award-2026", "aspai-2026"]);
    expect(app.querySelector<HTMLElement>('[data-entry-id="mukho-2026"] .time-travel-card-overlay strong')?.textContent).toBe(
      "2026.01.30",
    );
    expect(app.querySelector<HTMLButtonElement>('[data-entry-id="sports-day-2026"]')?.textContent).toContain(
      "2026.05.08",
    );
    expect(
      app.querySelector<HTMLElement>('[data-entry-id="hyukjun-birthday-2026"] .time-travel-card-overlay span')
        ?.textContent,
    ).toBe("Hyukjun's Birthday Party");

    app.querySelector<HTMLButtonElement>('[data-entry-id="mukho-2026"]')?.click();
    expect(app.querySelector(".time-travel-lightbox")?.hasAttribute("hidden")).toBe(false);
    expect(app.querySelector(".time-travel-viewer__titlebar")?.textContent).toContain("2026.01.30");
    expect(app.querySelector<HTMLImageElement>(".time-travel-viewer__stage img")?.src).toContain(
      "2026-01-30-mukho.webp",
    );
    app.querySelector<HTMLButtonElement>('[aria-label="Next photo"]')?.click();
    expect(app.querySelector<HTMLImageElement>(".time-travel-viewer__stage img")?.src).toContain(
      "seongju.webp",
    );
    app.querySelector<HTMLButtonElement>('[aria-label="Close photo viewer"]')?.click();
    expect(app.querySelector(".time-travel-lightbox")?.hasAttribute("hidden")).toBe(true);
    document.dispatchEvent(new CustomEvent("time-travel:open-date", { detail: { date: "2026.05.08" } }));
    expect(app.querySelector(".time-travel-viewer__titlebar")?.textContent).toContain("2026.05.08");
    expect(app.querySelector<HTMLImageElement>(".time-travel-viewer__stage img")?.src).toContain("sports-day");
    app.dispatchEvent(new CustomEvent("app:dispose"));
  });

  it("opens Work Archive folders in the configured order", () => {
    const app = renderWorkArchive();
    const labels = [...app.querySelectorAll(".project-folder span")].map((label) => label.textContent);
    expect(labels).toEqual([
      "Conference",
      "Presentations",
      "Competitions",
      "Industry Projects",
      "Side Projects",
    ]);
    expect(app.querySelector(".folder-content-date")?.textContent).toBe("2026.11");
    expect(app.querySelector(".folder-content-title")?.textContent).toContain("PaCT");

    const publications = [...app.querySelectorAll<HTMLButtonElement>(".project-folder")].find(
      (button) => button.textContent === "Conference",
    );
    publications?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    expect(app.querySelector(".project-details__authors")?.textContent).toBe(
      "Authors: Mingyun Kang, Yongjae Lee, Gibeom Park, Hyerim Bae*",
    );
    expect(app.querySelector(".project-details__status")?.textContent).toBe(
      "Presented at the 20th International Conference on Innovative Computing, Information and Control (ICICIC 2026) · Best Presentation Award",
    );
    app.querySelector<HTMLButtonElement>(".explorer-up")?.click();

    const presentations = [...app.querySelectorAll<HTMLButtonElement>(".project-folder")].find(
      (button) => button.textContent === "Presentations",
    );
    presentations?.click();
    expect(app.querySelectorAll(".folder-content-group")).toHaveLength(2);
    expect(
      [...app.querySelectorAll<HTMLElement>(".folder-content-group")].map((group) => group.dataset.contentType),
    ).toEqual(["folder", "files"]);
    expect(
      [...app.querySelectorAll(".folder-content-heading strong")].map((heading) => heading.textContent),
    ).toEqual(["📁 Newcomer Study", "▤ Files"]);
    presentations?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    expect(app.querySelector(".explorer-address")?.textContent).toContain("Presentations");
    expect(app.querySelector(".app-status")?.textContent).toBe("2 object(s)");
    expect(
      [...app.querySelectorAll(".project-folder span")].map((item) => item.textContent),
    ).toEqual([
      "Newcomer Study",
      "2026.08 PaCHITA: A Patched Channel-Independent Transformer for Business Process Anomaly Detection",
    ]);
    expect(
      [...app.querySelectorAll(".folder-content-title")].map((item) => item.textContent),
    ).toEqual([
      "Data-Aware LSTM for Predictive Process Monitoring",
      "Time-Series Clustering Study",
    ]);

    app.querySelectorAll<HTMLButtonElement>(".project-folder")[1]?.click();
    expect(app.querySelector(".project-details__status")?.textContent).toContain("ASPAI 2026");
    expect(app.querySelector(".archive-viewer-page")?.textContent).toBe("1 / 28");

    app.querySelector<HTMLButtonElement>(".project-folder")?.dispatchEvent(
      new MouseEvent("dblclick", { bubbles: true }),
    );
    expect(app.querySelector(".explorer-address")?.textContent).toContain("Presentations\\Newcomer Study");
    expect(app.querySelector(".app-status")?.textContent).toBe("2 object(s)");
    expect(app.querySelector(".archive-viewer-page")?.textContent).toBe("1 / 25");
    expect(app.querySelector<HTMLImageElement>(".archive-viewer-image")?.src).toContain("page-001.webp");
    expect(app.querySelector(".project-details__links")).toBeNull();
    app.querySelectorAll<HTMLButtonElement>(".archive-viewer-toolbar button")[1]?.click();
    expect(app.querySelector(".archive-viewer-page")?.textContent).toBe("2 / 25");
    expect(app.querySelector<HTMLImageElement>(".archive-viewer-image")?.src).toContain("page-002.webp");

    app.querySelector<HTMLButtonElement>(".explorer-up")?.click();
    expect(app.querySelector(".explorer-address")?.textContent).toBe("C:\\Mingyun\\Work Archive\\Presentations");
    app.querySelector<HTMLButtonElement>(".explorer-up")?.click();
    expect(app.querySelector(".explorer-address")?.textContent).toBe("C:\\Mingyun\\Work Archive");

    const competitions = [...app.querySelectorAll<HTMLButtonElement>(".project-folder")].find(
      (button) => button.textContent === "Competitions",
    );
    competitions?.click();
    expect(
      [...app.querySelectorAll(".folder-content-title")].slice(0, 2).map((item) => item.textContent),
    ).toEqual([
      "POSTECH OIBC Challenge × 6th POSTECH–UNIST–KAIST AI & Data Science Competition",
      "Veterans Public Data & AI Idea Contest",
    ]);
    expect(
      [...app.querySelectorAll(".folder-content-list .project-award-label")].map((item) => item.textContent),
    ).toEqual([
      "POSTECH OIBC Director's Award · Top 3",
      "Minister of Patriots and Veterans Affairs Award · Top 5",
      "SNU KOSSDA Director's Award · Top 7",
      "Korea East-West Power President's Award · Top 15",
      "PNU Industrial Mathematics Center Director's Award · Top 3",
      "Korea Institute for Healthy Family President's Award · Top 7",
    ]);
    competitions?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    expect(app.querySelector(".project-folder span")?.textContent).toBe(
      "2026.12 POSTECH OIBC Challenge × 6th POSTECH–UNIST–KAIST AI & Data Science Competition",
    );
    app.querySelectorAll<HTMLButtonElement>(".project-folder")[1]?.click();
    expect(app.querySelector(".project-details__meta")?.textContent).toContain(
      "2026.08| AI-Based Location and Coverage Analysis for Quasi-Veterans HospitalsMinister of Patriots and Veterans Affairs Award · Top 5",
    );
    app.querySelectorAll<HTMLButtonElement>(".project-folder")[2]?.click();
    expect(app.querySelector(".project-details__award")).toBeNull();
    expect(app.querySelector(".project-details__meta .project-award-label")?.textContent).toBe(
      "SNU KOSSDA Director's Award · Top 7",
    );
    expect(app.querySelector(".app-status")?.textContent).toBe("7 object(s)");
    app.querySelectorAll<HTMLButtonElement>(".project-folder")[5]?.click();
    expect(
      [...app.querySelectorAll<HTMLAnchorElement>(".archive-viewer-toolbar a")].map((link) => link.textContent),
    ).toEqual(["Open PDF ↗", "GitHub ↗"]);

    app.querySelector<HTMLButtonElement>(".explorer-up")?.click();

    const industryProjects = [...app.querySelectorAll<HTMLButtonElement>(".project-folder")].find(
      (button) => button.textContent === "Industry Projects",
    );
    industryProjects?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    expect([...app.querySelectorAll(".project-folder span")].map((span) => span.textContent).slice(0, 2)).toEqual([
      "2026.11 Automated E-Commerce Review Collection & AI Sentiment Category Classification Dashboard",
      "2026.07 AI Motion Analysis-Based Shop-Floor Standard Work Instruction System",
    ]);
    expect(app.querySelector(".app-status")?.textContent).toBe("3 object(s)");
    app.querySelectorAll<HTMLButtonElement>(".project-folder")[1]?.click();
    expect(app.querySelector(".archive-viewer-page")?.textContent).toBe("1 / 18");
  });

  it("opens Work Archive folders with one mobile tap", () => {
    const originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    const app = renderWorkArchive();
    const presentations = [...app.querySelectorAll<HTMLButtonElement>(".project-folder")].find(
      (button) => button.textContent === "Presentations",
    );

    presentations?.click();

    expect(app.querySelector(".explorer-address")?.textContent).toContain("Presentations");
    Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
  });
});

describe("CV experience", () => {
  it("lists the statistics office internship with its dates", () => {
    const app = renderCv();
    expect(app.textContent).toContain("Dongnam Regional Statistics Office");
    expect(app.textContent).toContain("2024.06–12");
  });
});
