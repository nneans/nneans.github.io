export interface ProjectPreview {
  pdfUrl: string;
  pageBaseUrl: string;
  pageCount: number;
}

export interface Project {
  id: string;
  title: string;
  entryTitle?: string;
  description: string;
  authors?: string;
  status?: string;
  period: string;
  completedAt: string;
  stack: string[];
  awardLabel?: string;
  awardTier?: "grand" | "excellence" | "merit" | "paper";
  venue?: string;
  partner?: string;
  links: { label: string; url: string }[];
  preview?: ProjectPreview;
}

const documentPreview = (
  category: string,
  filename: string,
  previewId: string,
  pageCount: number,
): ProjectPreview => ({
  pdfUrl: `/assets/work-archive/${category}/${filename}`,
  pageBaseUrl: `/assets/work-archive/previews/${previewId}`,
  pageCount,
});

const documents = {
  windPower: documentPreview("competitions", "2025.12-wind-power-forecasting.pdf", "wind-power", 21),
  kbAi: documentPreview("competitions", "2025.08-kb-ai-challenge.pdf", "kb-ai", 19),
  pressureIndex: documentPreview("competitions", "2025.11-business-pressure-index.pdf", "pressure-index", 30),
  veteransHospital: documentPreview(
    "competitions",
    "2026.08-veterans-hospital-analysis.pdf",
    "veterans-hospital-analysis",
    21,
  ),
  minimumWage: documentPreview(
    "competitions",
    "2026.08-minimum-wage-impact-analysis.pdf",
    "minimum-wage-impact-analysis",
    12,
  ),
  kRecipe2Vec: documentPreview("industry-projects", "2025.12-k-recipe2vec.pdf", "k-recipe2vec", 32),
  aiWorkInstruction: documentPreview(
    "industry-projects",
    "2026.07-ai-work-instruction.pdf",
    "ai-work-instruction",
    18,
  ),
  timeSeriesStudy: documentPreview(
    "presentations",
    "2025.10-time-series-clustering-study.pdf",
    "time-series-clustering-study",
    27,
  ),
  predictiveProcessStudy: documentPreview(
    "presentations",
    "2026.07-predictive-process-monitoring-study.pdf",
    "predictive-process-monitoring-study",
    25,
  ),
  aspaiPachita: documentPreview("presentations", "2026.08-aspai-pachita.pdf", "aspai-pachita", 28),
  pact: documentPreview("publications", "2026.07-pact.pdf", "pact", 8),
} as const;

export const portfolio = {
  name: "Mingyun Kang",
  role: "Industrial Data Engineer / Researcher",
  location: "Busan, Republic of Korea",
  email: "alsrbs3345@pusan.ac.kr",
  emails: ["alsrbs3345@pusan.ac.kr", "alsrbs3345@gmail.com"],
  phone: "+82 10-7564-7880",
  phoneHref: "+821075647880",
  github: "https://github.com/nneans",
  labUrl: "https://pnubaelab.github.io/",
  introduction: [
    "I'm a master's student in Industrial Data Engineering at BAE LAB, Pusan National University, advised by Prof. Hyerim Bae.",
    "I work on process mining, time series forecasting, and data analytics across diverse domains.",
  ],
  workspaceNote: "This space is my digital workspace—documenting research notes, dev projects, travel photos, and other things I enjoy.",
  interests: ["Process Mining", "Time Series Forecasting"],
  education: [
    { degree: "M.S. in Industrial Data Engineering", school: "Pusan National University · BAE LAB", period: "2026.08–Present" },
    { degree: "B.S. in Statistics", school: "Pusan National University", period: "2022.03–2026.08" },
  ],
  experience: [
    {
      role: "Intern",
      organization: "Dongnam Regional Statistics Office",
      period: "2024.06–12",
    },
  ],
  news: [
    {
      date: "2026.12",
      text: "Received the POSTECH OIBC Director's Award at the POSTECH OIBC Challenge × 6th POSTECH–UNIST–KAIST AI & Data Science Competition.",
    },
    { date: "2026.11", text: "PaCT received the Best Presentation Award at ICICIC 2026." },
    { date: "2026.08", text: "PaCHITA received the Best Paper Runner-up Award at ASPAI 2026." },
    {
      date: "2026.08",
      text: "Received the Minister of Patriots and Veterans Affairs Award at the Veterans Public Data & AI Idea Contest.",
    },
    {
      date: "2026.08",
      text: "Received the SNU KOSSDA Director's Award at the KOSSDA Undergraduate Data Visualization Contest.",
    },
    { date: "2026.07", text: "PaCT was accepted at ICICIC 2026." },
  ],
  projects: [
    {
      id: "oibc-solar",
      title: "POSTECH OIBC Challenge × 6th POSTECH–UNIST–KAIST AI & Data Science Competition",
      entryTitle: "Day-Ahead Solar Power Generation Forecasting",
      description: "Day-ahead solar power generation forecasting for aggregated small-scale PV resources (VPP).",
      period: "2026.12",
      completedAt: "2026.12",
      stack: ["Time Series", "LightGBM", "Ensemble", "Solar Power Forecasting"],
      awardLabel: "POSTECH OIBC Director's Award · Top 3",
      awardTier: "grand",
      links: [],
    },
    {
      id: "wind-power",
      title: "B.D.A × Korea East-West Power × 60Hz Wind Power Forecasting Competition",
      entryTitle: "Day-Ahead Wind Power Generation Forecasting Using Weather & Environmental Data",
      description: "A time-aware weighted ensemble using LightGBM and XGBoost with physics-informed and lag features.",
      period: "2025.12",
      completedAt: "2025.12",
      stack: ["Time Series", "XGBoost", "LightGBM", "Feature Engineering"],
      awardLabel: "Korea East-West Power President's Award · Top 15",
      awardTier: "merit",
      links: [
        {
          label: "Slides (PDF)",
          url: documents.windPower.pdfUrl,
        },
      ],
      preview: documents.windPower,
    },
    {
      id: "k-recipe2vec",
      title: "Quantitative Analysis of Korean Recipes & AI-Based Flavor Module Structuring",
      partner: "WAVE&VIBE Co., Ltd.",
      description: "A Korean ingredient-substitution system that learns recipe context with Word2Vec and Doc2Vec.",
      period: "2025.10–12",
      completedAt: "2025.12",
      stack: ["NLP", "Word2Vec", "Doc2Vec"],
      links: [
        { label: "GitHub", url: "https://github.com/nneans/k-recipe2vec" },
        {
          label: "Slides (PDF)",
          url: documents.kRecipe2Vec.pdfUrl,
        },
      ],
      preview: documents.kRecipe2Vec,
    },
    {
      id: "ai-work-instruction",
      title: "AI Motion Analysis-Based Shop-Floor Standard Work Instruction System",
      partner: "GOMOTEC Co., Ltd.",
      description:
        "An industry project that analyzes work and waiting segments and postural strain from shop-floor videos, delivering a digital work-instruction system in Korean, English, and Nepali.",
      period: "2026.05–07",
      completedAt: "2026.07",
      stack: ["Pose Estimation", "YOLO11n", "ONNX", "Multilingual UI"],
      links: [
        {
          label: "Report (PDF)",
          url: documents.aiWorkInstruction.pdfUrl,
        },
      ],
      preview: documents.aiWorkInstruction,
    },
    {
      id: "review-sentiment-dashboard",
      title: "Automated E-Commerce Review Collection & AI Sentiment Category Classification Dashboard",
      partner: "BB INNOVATION Co., Ltd.",
      description:
        "An industry project that analyzes 650K Naver Smart Store reviews at the sentence level with a fine-tuned KcELECTRA model and delivers a dashboard of complaint types, evidence reviews, and product-page suggestions.",
      period: "2026.10–11",
      completedAt: "2026.11",
      stack: ["KcELECTRA", "LoRA", "BERTopic", "Sentiment Analysis"],
      links: [],
    },
    {
      id: "mino",
      title: "Mino",
      description: "A smart asset-management platform that maps transaction records to spatial patterns and spending behavior.",
      period: "2025.11–2026.02",
      completedAt: "2026.02",
      stack: ["React Native", "SQLite", "Spatial Data"],
      links: [
        { label: "GitHub", url: "https://github.com/nneans/Mino" },
        { label: "Homepage", url: "https://nneans.github.io/Mino/" },
      ],
    },
    {
      id: "kb-ai",
      title: "KB AI Challenge",
      entryTitle: "BBOBBO For Foreigner: Voice-Based Multilingual Chatbot for Foreign Customers",
      description: "A multilingual voice chatbot using Whisper, NLLB, OCR, Ko-SBERT, and retrieval-augmented generation.",
      period: "2025.06–08",
      completedAt: "2025.08",
      stack: ["Whisper", "NLLB", "RAG", "Ko-SBERT", "Qdrant"],
      links: [
        { label: "GitHub", url: "https://github.com/nneans/KB_AI_Challenge" },
        {
          label: "Slides (PDF)",
          url: documents.kbAi.pdfUrl,
        },
      ],
      preview: documents.kbAi,
    },
    {
      id: "pressure-index",
      title: "Industry–Academia Industrial Mathematics & Data Exploration Competition",
      entryTitle: "District-Level Business Pressure Index Modeling for Busan",
      description: "A district-level early warning index for closure risk based on land price, card sales, and foot-traffic data.",
      period: "2025.11",
      completedAt: "2025.11",
      stack: ["Public Data", "Ridge Regression", "Visualization"],
      awardLabel: "PNU Industrial Mathematics Center Director's Award · Top 3",
      awardTier: "excellence",
      links: [
        {
          label: "Slides (PDF)",
          url: documents.pressureIndex.pdfUrl,
        },
      ],
      preview: documents.pressureIndex,
    },
    {
      id: "family-policy",
      title: "1st Public Data Family Policy Idea Contest",
      entryTitle: "Public Data-Based Tailored Family Support Policy for Child-Free Households",
      description: "A public-data analysis and policy proposal addressing support gaps for child-free newlywed households.",
      period: "2024.11",
      completedAt: "2024.11",
      stack: ["Public Data", "Policy Analysis", "Visualization"],
      awardLabel: "Korea Institute for Healthy Family President's Award · Top 7",
      awardTier: "merit",
      links: [],
    },
    {
      id: "time-series-clustering-study",
      title: "Time-Series Clustering Study",
      description: "A research study presentation comparing TMRC and DEETO approaches for deep time-series clustering.",
      period: "2025.10",
      completedAt: "2025.10",
      stack: ["Time Series", "Deep Clustering", "Representation Learning"],
      links: [
        {
          label: "Slides (PDF)",
          url: documents.timeSeriesStudy.pdfUrl,
        },
      ],
      preview: documents.timeSeriesStudy,
    },
    {
      id: "predictive-process-monitoring-study",
      title: "Data-Aware LSTM for Predictive Process Monitoring",
      description: "A research study presentation on complete remaining-trace and runtime prediction with a data-aware LSTM.",
      period: "2026.07",
      completedAt: "2026.07",
      stack: ["Process Mining", "Predictive Process Monitoring", "LSTM"],
      links: [
        {
          label: "Slides (PDF)",
          url: documents.predictiveProcessStudy.pdfUrl,
        },
      ],
      preview: documents.predictiveProcessStudy,
    },
    {
      id: "aspai-pachita",
      title: "PaCHITA: A Patched Channel-Independent Transformer for Business Process Anomaly Detection",
      description:
        "PaCHITA detects business process anomalies using overlapping patches and channel-independent Transformer encoding, identifying anomalous traces and responsible attributes without requiring clean logs or prior process knowledge.",
      authors: "Yongjae Lee, Mingyun Kang, Hyerim Bae*",
      status:
        "Presented at the 2nd Asia-Pacific Symposium on Process and Artificial Intelligence (ASPAI 2026) · Best Paper Runner-up Award",
      period: "2026.08",
      completedAt: "2026.08",
      stack: ["Process Mining", "Anomaly Detection", "Transformer", "Patch-Based Learning"],
      awardLabel: "Best Paper Runner-up Award",
      awardTier: "paper",
      venue: "ASPAI 2026",
      links: [
        {
          label: "Slides (PDF)",
          url: documents.aspaiPachita.pdfUrl,
        },
      ],
      preview: documents.aspaiPachita,
    },
    {
      id: "pact",
      title: "PaCT: Patch-Based Multi-Channel Transformer for Predictive Process Monitoring",
      description:
        "PaCT is a Transformer-based predictive process monitoring method that uses patch-based multi-channel event-log representations to perform next-activity, remaining-trace, and remaining-runtime prediction.",
      authors: "Mingyun Kang, Yongjae Lee, Gibeom Park, Hyerim Bae*",
      status:
        "Presented at the 20th International Conference on Innovative Computing, Information and Control (ICICIC 2026) · Best Presentation Award",
      period: "2026.07",
      completedAt: "2026.11",
      stack: ["Process Mining", "Predictive Process Monitoring", "Transformer"],
      awardLabel: "Best Presentation Award",
      awardTier: "paper",
      venue: "ICICIC 2026",
      links: [
        {
          label: "Paper (PDF)",
          url: documents.pact.pdfUrl,
        },
      ],
      preview: documents.pact,
    },
    {
      id: "veterans-hospital-analysis",
      title: "Veterans Public Data & AI Idea Contest",
      entryTitle: "AI-Based Location and Coverage Analysis for Quasi-Veterans Hospitals",
      description: "A public-data and spatial optimization project analyzing locations and service coverage for veterans hospitals.",
      period: "2026.08",
      completedAt: "2026.08",
      stack: ["Public Data", "Spatial Analysis", "MCLP", "OSRM"],
      awardLabel: "Minister of Patriots and Veterans Affairs Award · Top 5",
      awardTier: "merit",
      links: [
        {
          label: "Slides (PDF)",
          url: documents.veteransHospital.pdfUrl,
        },
      ],
      preview: documents.veteransHospital,
    },
    {
      id: "minimum-wage-impact-analysis",
      title: "KOSSDA Undergraduate Data Visualization Contest",
      entryTitle: "Does a Minimum Wage Increase Promise a Better Tomorrow?",
      description: "A cross-validation study of macro- and micro-level data examining minimum wage changes and labor market structure.",
      period: "2026.08",
      completedAt: "2026.08",
      stack: ["Data Visualization", "Labor Market", "K-Means", "Statistical Analysis"],
      awardLabel: "SNU KOSSDA Director's Award · Top 7",
      awardTier: "excellence",
      links: [
        {
          label: "Entry (PDF)",
          url: documents.minimumWage.pdfUrl,
        },
      ],
      preview: documents.minimumWage,
    },
  ] satisfies Project[],
};
