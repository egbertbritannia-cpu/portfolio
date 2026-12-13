export interface SocialLink {
  label: string;
  href: string;
  handle: string;
}

export interface ExperienceItem {
  role: string;
  company: string;
  location: string;
  period: string;
  summary: string;
  highlights: string[];
}

export interface ProjectItem {
  slug: string;
  title: string;
  tagline: string;
  year: string;
  role: string;
  category: string;
  description: string;
  highlights: string[];
  stack: string[];
  repoUrl?: string;
  liveUrl?: string;
}

export interface SkillGroup {
  category: string;
  items: string[];
}

export interface PortfolioData {
  profile: {
    name: string;
    role: string;
    headline: string;
    subheadline: string;
    location: string;
    availability: string;
    email: string;
    resumeUrl: string;
    avatarUrl: string;
    socials: SocialLink[];
  };
  about: {
    paragraphs: string[];
    focusAreas: { title: string; detail: string }[];
  };
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: SkillGroup[];
}

export const portfolioData: PortfolioData = {
  profile: {
    name: "Quach The Duong",
    role: "Software Engineering Student & AI Researcher",
    headline: "Bridging academic AI research with reliable, scalable software.",
    subheadline:
      "Software Engineering student at FPT University (100% Merit Scholarship) with hands-on Java Spring Boot experience and first-author research in NLP, Knowledge Graphs, and Explainable AI.",
    location: "Ho Chi Minh City, Vietnam",
    availability: "Open to Software & AI Engineering opportunities",
    email: "quachtheduong0212@gmail.com",
    resumeUrl: "/resume.pdf",
    avatarUrl: "/avatar.jpg",
    socials: [
      {
        label: "GitHub",
        href: "https://github.com/egbertbritannia-cpu",
        handle: "@egbertbritannia-cpu",
      },
      {
        label: "Phone",
        href: "tel:+84937655469",
        handle: "0937 655 469",
      },
    ],
  },
  about: {
    paragraphs: [
      "I'm a Software Engineering student at FPT University (Japanese Software Track, GPA 8.88/10.0) awarded a 100% Merit-based Academic Scholarship, with a genuine curiosity for exploring new technologies and bridging academic research with practical software.",
      "Through hands-on experience in Java Spring Boot development and researching NLP, Knowledge Graphs, Conformal Prediction, and automated software verification, I enjoy turning complex ideas into reliable, explainable systems.",
    ],
    focusAreas: [
      {
        title: "Applied AI & NLP",
        detail:
          "Transformer routing, LLM pipelines, Knowledge Graphs (NetworkX), and Explainable AI (SHAP, Captum).",
      },
      {
        title: "ML & Uncertainty",
        detail:
          "Sequence & tabular modeling (TCN, GRU, Extra Trees) calibrated with Conformal Prediction (CQR, HCP).",
      },
      {
        title: "Backend & Verification",
        detail:
          "Java Spring Boot, normalized SQL schemas, RESTful APIs, and automated testing (JaCoCo, PIT, Randoop).",
      },
    ],
  },
  experience: [
    {
      role: "Bachelor of Software Engineering (Japanese Software Track)",
      company: "FPT University",
      location: "Ho Chi Minh City, Vietnam",
      period: "Expected 2028",
      summary:
        "GPA: 8.88/10.0 (3.5/4.0) · Awarded 100% Merit-based Academic Scholarship.",
      highlights: [
        "First Author on two accepted conference papers (EAI FISAT 2026, ICIIT 2027) and two papers under review (ACIIDS 2027, ENASE 2027).",
        "Combining coursework in software engineering and Japanese language track with applied AI and software verification research.",
      ],
    },
    {
      role: "AI & Backend Developer (Personal Project)",
      company: "AI-Integrated Cultural Museum System",
      location: "Ho Chi Minh City, Vietnam",
      period: "July 2026 — Present",
      summary:
        "Architected a modular Java Spring Boot backend orchestrating cultural artifact metadata, exhibition records, and AI inference services.",
      highlights: [
        "Integrated NLP/LLM pipelines to build a context-aware, multilingual virtual assistant capable of grounded Q&A and cross-cultural query resolution.",
        "Designed normalized relational schemas and low-latency RESTful APIs to manage conversational context between the AI service layer and client interfaces.",
      ],
    },
  ],
  projects: [
    {
      slug: "cultural-museum-ai-system",
      title: "AI-Integrated Cultural Museum System",
      tagline:
        "Modular Java Spring Boot backend and multilingual LLM virtual assistant for grounded cultural Q&A.",
      year: "2026",
      role: "AI & Backend Developer",
      category: "Personal Project",
      description:
        "A full backend and AI orchestration platform built with Java Spring Boot to manage structured cultural artifact metadata, exhibition records, and low-latency NLP/LLM inference pipelines.",
      highlights: [
        "Architected a modular Spring Boot backend orchestrating artifact metadata, exhibition records, and AI inference services.",
        "Integrated NLP/LLM pipelines for a context-aware, multilingual virtual assistant with grounded Q&A and cross-cultural query resolution.",
        "Designed normalized relational schemas and low-latency RESTful APIs to manage conversational context across client interfaces.",
      ],
      stack: ["Java", "Spring Boot", "NLP / LLM", "SQL", "RESTful APIs"],
      repoUrl: "https://github.com/egbertbritannia-cpu",
    },
    {
      slug: "kgqa-graph-algorithms",
      title: "Graph Algorithms for Academic KGQA",
      tagline:
        "Lightweight 554-node CSO Knowledge Graph QA pipeline with sub-millisecond explainable multi-hop reasoning.",
      year: "2026",
      role: "First Author · EAI FISAT 2026 (Accepted)",
      category: "Research",
      description:
        "Applying Graph Algorithms to Knowledge Graph Construction for Academic QA Systems—extracting a 554-node, 1,448-edge CSO concept graph and mapping natural-language queries to deterministic, traceable reasoning paths.",
      highlights: [
        "Benchmarked BFS, DFS, Dijkstra, and A* search strategies in NetworkX across 16 complex academic queries on path cost, node expansions, and runtime.",
        "Achieved sub-millisecond retrieval with BFS (0.123 ms average runtime) and minimized search space via A*.",
        "Generated deterministic, traceable path-based explanations for downstream academic QA.",
      ],
      stack: ["Python", "NetworkX", "Knowledge Graphs", "BFS / A*", "Explainable AI"],
    },
    {
      slug: "serf-electra-roberta-fusion",
      title: "SERF: Selective ELECTRA–RoBERTa Fusion",
      tagline:
        "Confidence- and margin-aware dynamic routing cutting median inference latency by 34.1% on requirements classification.",
      year: "2026",
      role: "First Author · ICIIT 2027 (Accepted)",
      category: "Research",
      description:
        "Selective ELECTRA–RoBERTa Fusion for Requirements Classification—a dynamic routing pipeline dispatching inputs between lightweight single encoders and an ELECTRA–RoBERTa fusion branch.",
      highlights: [
        "Benchmarked 12-class classification across 969 PROMISE_EXP requirements under random and project-disjoint splits.",
        "Accelerated median inference latency by 34.1% (13.95 ms vs. 21.17 ms) compared to static fusion while preserving competitive Macro-F1 (0.731 vs. 0.733).",
        "Analyzed p95 tail-latency trade-offs against static-fusion and single-encoder baselines.",
      ],
      stack: ["Python", "PyTorch", "ELECTRA", "RoBERTa", "Hugging Face"],
    },
    {
      slug: "battery-forecast-conformal-calibration",
      title: "Reliability of Battery Forecasts (CQR / HCP)",
      tagline:
        "End-to-end SoH30 & RUL forecasting across 781 lithium-ion cells with trajectory-level conformal calibration.",
      year: "2026",
      role: "First Author · ACIIDS 2027 (Under Review)",
      category: "Research",
      description:
        "Pointwise Coverage Overstates the Reliability of Battery Forecasts—evaluating uncertainty quantification across 781 lithium-ion cells from 12 data sources under strict leave-one-source-out splits.",
      highlights: [
        "Trained and calibrated TCN, GRU, and Extra Trees models integrated with Conformal Prediction (CQR, HCP) for 30-cycle-ahead capacity (SoH30) and RUL.",
        "Identified shared-history data-leakage pitfalls across multi-source battery datasets.",
        "Demonstrated how trajectory-level calibration corrects overconfident pointwise prediction intervals.",
      ],
      stack: ["Python", "PyTorch", "TCN / GRU", "Extra Trees", "Conformal Prediction"],
    },
    {
      slug: "java-branch-coverage-mutation",
      title: "Branch Coverage & Mutation Score in Java APIs",
      tagline:
        "Automated Randoop, JaCoCo, and PIT verification pipeline across 29 Java API scopes.",
      year: "2026",
      role: "First Author · ENASE 2027 (Under Review)",
      category: "Research",
      description:
        "Branch Coverage and Raw Mutation Score Correlations in Java APIs—establishing reliable automated evaluation metrics for software verification across four open-source Java systems.",
      highlights: [
        "Designed an automated test-generation and mutation-testing pipeline using Randoop, JaCoCo, and PIT across 29 API scopes (Collection, Loop, Recursion).",
        "Conducted statistical sensitivity and Spearman correlation analyses (ρ = 0.654 raw vs. 0.288 filtered).",
      ],
      stack: ["Java", "Randoop", "JaCoCo", "PIT", "Statistical Analysis"],
    },
  ],
  skills: [
    {
      category: "Applied AI & NLP",
      items: [
        "Python",
        "PyTorch",
        "Hugging Face (ELECTRA, RoBERTa)",
        "LLM Integration",
        "Knowledge Graphs (NetworkX)",
        "Explainable AI (SHAP, Captum)",
      ],
    },
    {
      category: "Machine Learning & Data",
      items: [
        "TCN / GRU / Extra Trees",
        "Conformal Prediction (CQR, HCP)",
        "Scikit-learn",
        "Feature Engineering",
        "Data Processing",
      ],
    },
    {
      category: "Backend & Engineering Tools",
      items: [
        "Java (Spring Boot)",
        "SQL",
        "RESTful APIs",
        "Git",
        "Linux / Cloud",
        "JaCoCo / PIT / Randoop",
      ],
    },
    {
      category: "Languages",
      items: [
        "English (B2 Upper-Intermediate)",
        "Japanese (Elementary)",
      ],
    },
  ],
};
