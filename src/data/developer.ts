/**
 * Developer portfolio data
 * Customize this file with your own information
 */

export const developerInfo = {
  name: "Sayed Mirchoni",
  profileImage: '/sayed-hd.webp',
  title: "Full-Stack & Mobile Developer",
  tagline: "Building web and mobile products with React, Flutter and Odoo",
  heroSubtitle: "Building web and mobile products with React, Flutter, Odoo and Python",
  email: "www.naayaab2004@gmail.com",
  phone: "+91 8618238048",
  location: "Savanur, Karnataka, India",
  timezone: "IST",
  // Used to calculate "experience" automatically, so the site stays accurate over time
  careerStart: "2026-04-01",
  graduationYear: 2026,
  projectsCompleted: 12,
  // Edit this when your job-search status changes
  availability: {
    open: true,
    label: "Open to new opportunities",
    note: "Open to full-stack, frontend and mobile engineering roles, and freelance projects.",
  },

  biography: `I'm a Software Developer in Hubli, Karnataka, and a 2026 Computer Science graduate. I build web and mobile products on top of Odoo, from Flutter apps to React portals, for teams in aviation, logistics and business communication.

At Geelani Consultancy and Solutions I've shipped a Flutter messaging app integrated with Odoo and Firebase push notifications, an IRROPS passenger management system for Air India and Air India Express, a communication module that connects everyone handling a disruption, a B2B transport and fleet platform with agency and vendor portals, and Hotel Pulse, which predicts hotel room shortages. Before that, I built and deployed full-stack personal projects in e-commerce, healthcare, fitness and agriculture.

I care about understanding the user's problem first, then delivering clean, reliable software that solves it.`,

  funFacts: [
    "Shipped 12 projects across web, mobile, and Odoo, from first commit to production",
    "My first real project was a gym membership platform",
    "I can visualize a product from a conversation and turn requirements into a clear UI before writing code",
    "Fueled by ~2 cups of coffee per coding session",
  ],

  education: [
    {
      degree: "B.E in Computer Science",
      school: "Smt Kamala and Shri Venkappa M Agadi College of Engineering and Technology",
      year: "2026",
      focus: "Software Engineering & AI",
    },
  ],

  experiences: [
    {
      role: "Software Developer",
      organization: "Geelani Consultancy and Solutions",
      period: "Apr 2026 – Present",
      current: true,
      location: "Hubli, India",
      description: "Building web and mobile products on Odoo: a Flutter communication app with Firebase push notifications, an IRROPS passenger management system for Air India and Air India Express with its own communication module, a B2B transport and fleet platform with agency and vendor portals, and Hotel Pulse for predicting hotel room shortages.",
      skills: ["Flutter", "Dart", "React.js","Next.js", "Odoo", "Django", "Python", "FastAPI", "Firebase", "Traccar", "Mattermost"],
      // What I shipped here; `projectId` links a line to its project card
      achievements: [
        { text: "Shipped GeeLo, a Flutter messaging app with chat, groups, push notifications, attendance, tasks and invoices", projectId: "geelo-odoo-communication" },
        { text: "Built the React ops portal Air India and Air India Express use to manage passengers, hotels, transport and meals during disruptions", projectId: "airline-irrops-passenger-management" },
        { text: "Built RIDE, a multi-tenant dispatch platform with agency, vendor and platform-console portals and live vehicle tracking", projectId: "b2b-transport-fleet-management" },
        { text: "Built the IRROPS communication module that brings ops, transport, hotels and ground teams into one conversation per disruption, on Mattermost", projectId: "irrops-communication-module" },
        { text: "Built Hotel Pulse, which predicts hotel room shortages from past demand, festivals, IPL matches and other events", projectId: "hotel-pulse" },
      ],
    },
    {
      role: "B.E. in Computer Science",
      organization: "Smt Kamala and Shri Venkappa M Agadi College of Engineering and Technology",
      period: "2022 – 2026",
      current: false,
      location: "Karnataka, India",
      description: "Graduated in early 2026 with a focus on software engineering and AI. Alongside coursework, built and deployed full-stack projects including Vivid Commerce, HealthBloom, Resume Savvy, Gym Buddy and FarmWise Hub.",
      skills: ["Data Structures", "Algorithms", "DBMS", "Python", "Software Engineering"],
      achievements: [
        { text: "Built and deployed full-stack projects across e-commerce, healthcare, fitness and agriculture", projectId: "vivid-commerce" },
        { text: "Graduated in 2026 with a focus on software engineering and AI" },
      ],
    },
  ],

  socialLinks: {
    github: "https://github.com/Sayednaayaab",
    linkedin: "https://www.linkedin.com/in/sayed-mirchoni/",
    twitter: "https://x.com/NaayaabM74053?t=YTevlnX_FHVKampX9r-3TA&s=09",
    email: "mailto:www.naayaab2004@gmail.com",
  },

  resumeUrl: "/SAYED__RESUME.pdf",
};

export const skills = {
  frontend: [
    { name: "React.js", level: 95, icon: "react" },
    { name: "TypeScript", level: 90, icon: "typescript" },
    { name: "JavaScript", level: 95, icon: "javascript" },
    { name: "HTML/CSS", level: 95, icon: "html" },
    { name: "Tailwind CSS", level: 90, icon: "tailwind" },
    { name: "Next.js", level: 90, icon: "nextjs" },
  ],
  backend: [
    { name: "Python", level: 90, icon: "python" },
    { name: "Odoo", level: 88, icon: "odoo" },
    { name: "Express.js", level: 85, icon: "express" },
    { name: "Node.js", level: 85, icon: "nodejs" },
    { name: "Flask", level: 85, icon: "flask" },
    { name: "Django", level: 90, icon: "django" },
    { name: "FastAPI", level: 80, icon: "fastapi" },
    { name: "Firebase", level: 80, icon: "firebase" },
  ],
  mobile: [
    { name: "Java", level: 85, icon: "java" },
    { name: "Kotlin", level: 80, icon: "kotlin" },
    { name: "React Native", level: 80, icon: "react-native" },
    { name: "Flutter", level: 95, icon: "flutter" },
    { name: "Dart", level: 85, icon: "dart" },
  ],
  tools: [
    { name: "GitHub", level: 92 },
    { name: "Figma", level: 70 },
    { name: "n8n", level: 80 },
    { name: "LLMs", level: 85 },
    { name: "RAG", level: 80 },
    { name: "Docker", level: 75 },
    { name: "Vercel", level: 88 },
    { name: "Traccar", level: 75 },
  ],
};

export interface ServiceItem {
  title: string;
  description: string;
  fullDescription: string;
  icon: string;
  capabilities: string[];
  techStack: string[];
}

export const services: ServiceItem[] = [
  {
    title: "Custom Web Applications",
    description: "End-to-end full-stack web applications engineered for speed, high scalability, and seamless user experiences.",
    fullDescription: "I design and build enterprise-grade web applications from concept to deployment. Using modern frameworks like React.js and Next.js paired with robust Node.js/Express backends, every solution is architected with clean design patterns, modular state management, and responsive interfaces that load instantly across all devices.",
    icon: "code",
    capabilities: [
      "Component-driven Architecture with React & TypeScript",
      "Global State Management & Real-time Caching",
      "Responsive Glassmorphism & Micro-animations",
      "SEO Optimization & Web Core Vitals Excellence"
    ],
    techStack: ["React.js", "Next.js", "TypeScript", "Tailwind CSS", "Node.js", "Vite"]
  },
  {
    title: "E-commerce Solutions",
    description: "Custom storefronts with high-conversion checkout flows, real-time inventory management, and secure payments.",
    fullDescription: "Modern e-commerce platforms engineered to maximize conversions and deliver fluid shopping experiences. Features include high-speed product filtering, persistent carts, multi-currency payment gateway integrations (Stripe, Razorpay), automated order fulfillment webhooks, and intuitive administrative dashboards for inventory analytics.",
    icon: "shopping",
    capabilities: [
      "Secure Multi-Gateway Checkout (Stripe, Razorpay)",
      "Dynamic Product Catalog with Fast Search & Filters",
      "Admin Dashboard with Real-time Inventory Analytics",
      "Automated Email Receipts & Order Notifications"
    ],
    techStack: ["React.js", "Node.js", "Tailwind CSS", "REST APIs", "Stripe API", "MongoDB/SQL"]
  },
  {
    title: "Android App Development",
    description: "High-performance native and cross-platform mobile apps engineered with Java, Kotlin, and React Native.",
    fullDescription: "Crafting intuitive, responsive Android mobile experiences tailored to user needs. Utilizing Android Studio, Kotlin, and modern Material Design 3 guidelines, I build apps that handle complex background tasks, offline synchronization, secure local storage, and push notifications with zero lag and low battery consumption.",
    icon: "android",
    capabilities: [
      "Native Java & Kotlin Architecture",
      "Offline Data Sync & Room Database Caching",
      "Material Design 3 & Intuitive Mobile UX",
      "Push Notifications & Device Hardware Integrations"
    ],
    techStack: ["Android Studio", "Kotlin", "Java", "React Native", "Firebase", "Room DB"]
  },
  {
    title: "Technical Consulting",
    description: "Architecture reviews, performance audits, and technology strategy for scaling development workflows.",
    fullDescription: "Strategic technical guidance to help startups and engineering teams choose the right stack, optimize existing codebases, and eliminate bottlenecks. I conduct thorough code audits, database query profiling, security reviews, and advise on best practices for microservices, state machines, and CI/CD pipelines.",
    icon: "consulting",
    capabilities: [
      "Full-Stack Codebase & Performance Audits",
      "Frontend & Backend Architecture Blueprinting",
      "Security, CORS & Authentication Hardening",
      "Deployment & CI/CD Strategy"
    ],
    techStack: ["System Design", "Web Performance", "API Security", "Git & CI/CD", "Cloud Architecture"]
  },
  {
    title: "Flask Backend Development",
    description: "Lightweight, high-speed Python Flask APIs and microservices for data processing and AI backends.",
    fullDescription: "Specialized backend microservices built with Python and Flask for fast, lean execution. Ideal for AI model inference servers, data aggregation pipelines, RESTful endpoints, and asynchronous tasks. Engineered with proper token authentication, rate limiting, and database ORM integrations.",
    icon: "backend",
    capabilities: [
      "RESTful API Engineering & Swagger Documentation",
      "Python AI Model Serving & Inference Pipelines",
      "JWT Authentication & Role-based Authorization",
      "PostgreSQL & SQLite SQLAlchemy Integration"
    ],
    techStack: ["Python", "Flask", "SQLAlchemy", "PostgreSQL", "Docker", "Gunicorn"]
  },
  {
    title: "AI & LLM Integration",
    description: "Integrating Large Language Models and Retrieval-Augmented Generation (RAG) into intelligent web apps.",
    fullDescription: "Empower your web applications with artificial intelligence. I integrate cutting-edge OpenAI, Claude, and open-source LLM APIs to build automated document parsers, semantic search engines, resume analyzers, and conversational assistants with Retrieval-Augmented Generation (RAG) and vector databases.",
    icon: "ai",
    capabilities: [
      "Retrieval-Augmented Generation (RAG) Pipelines",
      "OpenAI & Anthropic API End-to-End Integration",
      "Vector Embeddings & Semantic Document Search",
      "Intelligent Content Generation & Resume Parsing"
    ],
    techStack: ["OpenAI API", "Python", "RAG Systems", "Vector DBs", "LangChain", "Node.js"]
  },
  {
    title: "Automation with N8N",
    description: "Custom workflow automation and multi-service integrations for effortless business operations.",
    fullDescription: "Streamline repetitive business processes and connect disparate platforms using N8N workflow automation. I create resilient webhook listeners, automated CRM synchronizations, automated notification pipelines (Slack, Discord, Email), and schedule automated scraping or sync jobs without costly custom maintenance.",
    icon: "automation",
    capabilities: [
      "Multi-Platform Webhook Integrations",
      "Automated CRM, Spreadsheet & Email Sync",
      "Error Handling & Fallback Notification Alerts",
      "Self-Hosted N8N Deployment & Maintenance"
    ],
    techStack: ["n8n", "Webhooks", "REST APIs", "Node.js", "Docker", "Cloud Cron"]
  },
  {
    title: "Vercel Deployment",
    description: "Zero-downtime edge deployments, custom domains, and serverless functions optimized for maximum speed.",
    fullDescription: "Production deployment setups ensuring maximum uptime, global CDN edge caching, and blazing-fast TTFB (Time to First Byte). I configure custom domains, SSL certificates, environment secrets, preview branch workflows, and serverless edge functions for resilient production launches.",
    icon: "deploy",
    capabilities: [
      "Edge Network CDN Configuration & Optimization",
      "Serverless API Functions & Middleware Routing",
      "Custom Domain, DNS & SSL Provisioning",
      "CI/CD Git Integrations with Preview Environments"
    ],
    techStack: ["Vercel", "Serverless Functions", "Edge Middleware", "DNS Management", "Git"]
  },
];

export interface Project {
  id: string;
  title: string;
  category: string;
  description: string;
  longDescription: string;
  image: string;
  techStack: string[];
  /** Omitted for private company projects */
  liveUrl?: string;
  /** Omitted for private company projects */
  githubUrl?: string;
  featured: boolean;
  /** Built as part of company work; shown with a "Company Project" badge instead of links */
  professional?: boolean;
  /** Built independently for a client; shown with a "Freelance Project" badge */
  freelance?: boolean;
  challenges?: string[];
  highlights?: string[];
  /** Main building blocks in order, shown as a system overview in the project details panel */
  architecture?: string[];
}

export const projects: Project[] = [
  // Professional company projects (private: no public repo or demo)
  {
    id: "geelo-odoo-communication",
    title: "GeeLo — Odoo Communication App",
    category: "Mobile App",
    description: "WhatsApp-style mobile messaging app for Odoo: real-time chats and groups, media sharing, inline-reply push notifications, and built-in ERP screens for attendance, tasks and invoices.",
    longDescription: "Built GeeLo, a production-ready mobile messaging app that fixes the usability limits of Odoo's web-based chat. The Flutter client talks to a custom Odoo module over session-authenticated APIs and supports direct and group chats, replies, forwarding, emoji reactions, typing indicators, read receipts and in-chat search. Files, images and audio can be previewed and sent with captions, and shared into a chat straight from any other Android app. Firebase push notifications work in every app state, with Reply and Mark as Read actions on the notification itself and a queue that processes them once the app reopens. The same app also covers attendance check-in and check-out with reminders, tasks, projects and invoices, so staff use one app for chat and daily work.",
    image: "https://images.unsplash.com/photo-1611746872915-64382b5c76da?auto=format&fit=crop&w=1200&q=85",
    techStack: ["Flutter", "Dart", "Riverpod", "Odoo", "Python", "Firebase Cloud Messaging", "Dio"],
    featured: true,
    professional: true,
    architecture: ["Flutter app (Riverpod, go_router)", "Dio + cookie session", "Odoo module (Python)", "Long-polling updates", "Firebase Cloud Messaging", "Secure credential storage"],
    highlights: [
      "Direct and group chat with replies, forwarding, reactions, typing indicators and read receipts",
      "Share files, images and audio into a chat from any Android app, in cold, background and foreground states",
      "Push notifications with inline Reply and Mark as Read, queued while the app is closed",
      "Attendance check-in and check-out with reminders, plus tasks, projects and invoices",
      "Odoo session login restored on relaunch, credentials kept in Android Keystore",
    ],
  },
  {
    id: "airline-irrops-passenger-management",
    title: "Airline IRROPS Passenger Management",
    category: "Aviation",
    description: "Ops portal for Air India and Air India Express disruptions: manage passengers in bulk, assign hotels, transport and meals, track issues, and report on billing, all with role-based access.",
    longDescription: "Built the React operations portal used during airline irregular operations (IRROPS) for Air India and Air India Express. Ops staff load passengers by bulk upload or scan, group them by flight, and assign hotels, transport and meals from one table, with history of every change. An auto-booking queue shows live status of bookings and lets staff edit or confirm them. A passenger issue workflow lets managers mark each passenger OK or raise a hotel or transport issue, then resolve it, matching the Flutter app. The portal also has MIS reports, billing-month accruals, user and rights management, an info-log audit trail, and Microsoft single sign-on. The Odoo backend enforces the same permissions as the UI, and the project went through code-quality, SAST, DAST and VAPT reviews, with Vitest and Playwright tests.",
    image: "https://images.unsplash.com/photo-1530521954074-e64f6810b32d?auto=format&fit=crop&w=1200&q=85",
    techStack: ["React 19", "TypeScript", "Vite", "Zustand", "Tailwind CSS", "Odoo", "Playwright", "Vitest"],
    featured: true,
    professional: true,
    architecture: ["Bulk upload & passenger scanning", "React ops portal (Zustand, Axios)", "Odoo backend (Python)", "Hotel, transport & meal assignment", "Auto-booking queue", "MIS reports & billing accruals"],
    highlights: [
      "Bulk passenger upload and a flight-grouped table with hotel, transport and meal assignment",
      "Auto-booking queue with live status and manual edit or confirm",
      "Passenger issue workflow: mark OK, raise issue, resolve, with server-side access checks",
      "MIS reports, billing-month accruals, user rights management and an audit log",
      "Microsoft SSO, Sentry monitoring, and unit and end-to-end test coverage",
    ],
  },
  {
    id: "b2b-transport-fleet-management",
    title: "B2B Transport & Fleet Management",
    category: "Logistics",
    description: "Multi-tenant B2B transport dispatch platform: agencies create and price trips, vendors accept with a vehicle and driver, with live tracking, billing and a partner API.",
    longDescription: "Built RIDE, a multi-tenant B2B transport dispatch platform for airline IRROPS operations and corporate clients on an agency and vendor model. Agencies create trips manually, in bulk or from rosters, price them (per-kilometre or hourly) and allocate them to vendors through timed offers that alert and then expire if unanswered. Vendors accept by assigning a vehicle and driver, then run the trip to completion. Trips follow a strict state machine, with live GPS tracking on maps, append-only billing and audit trails, idempotent APIs, and a webhook-based partner API. Three front ends sit on one Django backend: an agency admin portal, a vendor portal and a read-only platform console.",
    image: "https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&w=1200&q=85",
    techStack: ["React", "Next.js", "Django", "DRF", "PostgreSQL", "Redis", "Celery", "Traccar"],
    featured: true,
    professional: true,
    architecture: ["Agency admin portal (React)", "Vendor portal (React)", "Platform console (Next.js)", "Django REST API", "PostgreSQL + Redis", "Celery workers + Channels", "Traccar live tracking"],
    highlights: [
      "Manual, bulk and roster-based trip creation with per-kilometre and hourly pricing",
      "Timed vendor offers that alert, then expire, before ops re-allocates",
      "Vendor portal to assign vehicles and drivers, manage the fleet and run trips",
      "Live GPS tracking on maps, plus charts and reports for ops",
      "Tenant-isolated data, append-only billing, idempotent APIs and a transactional outbox for webhooks",
    ],
  },
  {
    id: "irrops-communication-module",
    title: "IRROPS Communication Module",
    category: "Communication",
    description: "One place for everyone handling a flight disruption to talk: airline ops, transport ops, hotels and ground teams, in channels tied to the flight, with Mattermost as the messaging engine.",
    longDescription: "Built the communication module for airline irregular operations (IRROPS). When a flight is delayed or cancelled, ops, transport ops, hotels and ground staff all need the same facts at the same time, and scattered calls and chat groups lose them. This module gives each disruption its own space: Mattermost runs the messaging underneath, while Django decides who belongs in which channel and React puts the conversation next to the work. Ops can ask a hotel to confirm rooms, transport ops can post vehicle and driver updates, and the airport team can report passenger movement, all in the thread for that flight. Changes in the IRROPS system, such as a hotel being assigned or a pickup being delayed, post to the right channel automatically, so people don't have to retype them. Each partner sees only the channels for their own work, and the message history stays with the disruption for handovers between shifts and later review.",
    image: "https://images.unsplash.com/photo-1761398352790-fa2278c2e1e9?auto=format&fit=crop&w=1200&q=85",
    techStack: ["React", "Django", "Mattermost", "REST APIs", "Webhooks"],
    featured: true,
    professional: true,
    architecture: ["Flight disruption opens", "Django sets up channels and members", "Mattermost messaging engine", "Ops, transport and hotels in one thread", "Automatic status updates", "History for shift handover"],
    highlights: [
      "Channels tied to a flight disruption, so every message has its context",
      "Airline ops, transport ops, hotels and ground teams in one conversation",
      "Hotel, transport and passenger updates posted automatically from the IRROPS system",
      "Role-based access: each hotel or transport partner sees only its own channels",
      "Searchable history that carries over between shifts",
    ],
  },
  {
    id: "hotel-pulse",
    title: "Hotel Pulse",
    category: "Hospitality",
    description: "Early-warning system for hotel rooms: it reads past demand alongside festivals, IPL matches, political and regional events, and alerts teams to the locations where rooms are about to run short.",
    longDescription: "Built Hotel Pulse, a system that warns teams about hotel room shortages before they happen. Rooms in a city can disappear for many reasons: a festival, an IPL match, an election rally, a conference, or weather and other regional disruption. Hotel Pulse brings those signals together with historic demand for each location, works out where and when pressure is likely to build, and raises an alert in advance. The Django backend stores past demand and the event calendar, scores upcoming dates for every location and serves the results through REST APIs. The React dashboard shows which cities need attention, for which dates, and the events behind each alert, so a team can block rooms early or line up nearby hotels instead of searching on the day.",
    image: "https://images.unsplash.com/photo-1776912421042-689d96eac142?auto=format&fit=crop&w=1200&q=85",
    techStack: ["React", "Django", "REST APIs", "Python"],
    featured: true,
    professional: true,
    architecture: ["Historic room demand", "Festivals, IPL, political and regional events", "Django prediction engine", "Demand score by city and date", "REST APIs", "React alert dashboard"],
    highlights: [
      "Predicts which locations will run short of rooms, and on which dates",
      "Combines historic demand with festivals, IPL matches, political and geographical events",
      "Advance alerts, so rooms can be blocked before demand peaks",
      "Every alert shows the events behind it, not just a number",
      "React dashboard on Django REST APIs that other systems can use too",
    ],
  },

  // Personal & college projects
  {
    id: "vivid-commerce",
    title: "Vivid Commerce Website",
    category: "E-commerce",
    description: "A vibrant e-commerce platform featuring dynamic product catalogs, seamless shopping cart experience, and modern checkout flow with integrated payment systems.",
    longDescription: "Built a scalable e-commerce solution with real-time inventory management, secure payment integration, order tracking, and a comprehensive admin panel with analytics.",
    image: "/images/projects/vivid-commerce.webp",
    techStack: ["React.js", "Node.js", "TailwindCSS","TypeScript","Vercel"],
    liveUrl: "https://vivid-commerce.vercel.app/",
    githubUrl: "https://github.com/Sayednaayaab/vivid-commerce.git",
    featured: true,
   
    challenges: [
      "Implementing real-time inventory sync across multiple warehouses",
      "Optimizing database queries for high-traffic periods",
      "Building a responsive checkout flow with minimal friction",
    ],
  },
  {
    id: "health-care-website",
    title: "Health Care Website",
    category: "Healthcare",
    description: "Comprehensive healthcare platform connecting patients with providers, featuring appointment scheduling, telemedicine capabilities, and secure health records management.",
    longDescription: "Developed a patient-focused healthcare platform with appointment booking, practitioner profiles, telehealth integration, and secure patient portal for managing health records.",
    image: "/images/projects/healthbloom.webp",
    techStack: ["React.js", "Node.js", "TailwindCSS","TypeScript","OpenApi","Vercel"],
    liveUrl: "https://healthbloom-care-cpjv.vercel.app/",
    githubUrl: "https://github.com/Sayednaayaab/healthbloom-care.git",
    featured: true,
  
    challenges: [
      "HIPAA compliance and data security",
      "Real-time telemedicine implementation",
      "Patient data privacy and encryption",
    ],
  },
  {
    id: "resume-builder-analyzer",
    title: "Resume Builder & Analyzer Website",
    category: "Productivity",
    description: "Advanced resume creation tool with AI-powered analysis, professional templates, skill matching, and real-time suggestions to improve your job prospects.",
    longDescription: "Developed an intelligent resume builder with NLP-based analysis that parses documents, extracts key information, and provides actionable feedback for job seekers using OpenAI API.",
    image: "/images/projects/resume-builder.webp",
    techStack: ["React.js", "Node.js", "TailwindCSS","TypeScript","Vercel"],
    liveUrl: "https://resume-savvy-dxhq.vercel.app/",
    githubUrl: "https://github.com/Sayednaayaab/resume-savvy.git",
    featured: true,
    
    challenges: [
      "Training NLP models on diverse resume formats",
      "Handling PDF parsing with varying structures",
      "Real-time feedback generation without latency",
    ],
  },
  {
    id: "gym-guide-website",
    title: "Gym Guide Website",
    category: "Fitness",
    description: "Complete fitness solution providing personalized workout plans, live class scheduling, trainer connections, and progress tracking for gym enthusiasts.",
    longDescription: "Created a comprehensive gym platform with personalized workout plans, class scheduling, trainer profiles, progress tracking dashboards, and fitness analytics.",
    image: "/images/projects/gymbuddy.webp",
    techStack: ["React.js", "Node.js", "TailwindCSS","TypeScript","Vercel"],
    liveUrl: "https://gymbuddy-ai-your-smart-coach.vercel.app/",
    githubUrl: "https://github.com/Sayednaayaab/gymbuddy-ai-your-smart-coach.git",
    featured: true,
   
    challenges: [
      "Real-time class scheduling and notifications",
      "Integration with wearable devices",
      "Personalized workout plan generation",
    ],
  },
  {
    id: "mm-rentals",
    title: "MM Rentals — Real Estate & Rental Portal",
    category: "Real Estate",
    description: "Freelance real estate and rental platform for a client, listing land for sale and shops, houses and apartments for lease or rent. Ads posted from an admin portal appear on the main portal.",
    longDescription: "Built a real estate and rental platform as a freelance project for a client. The main portal lists land for sale and shops, houses and apartments available for lease or rent. Listings are managed by the client through a separate admin portal: when an admin posts a property, the ad is created automatically on the main portal. Built with React and Supabase.",
    image: "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=85",
    techStack: ["React", "Supabase"],
    liveUrl: "https://mmrentals.vercel.app/",
    featured: true,
    freelance: true,
    architecture: ["Admin portal", "Supabase backend", "Main portal (React)", "Property ads"],
    highlights: [
      "Freelance project for a real estate and rental client",
      "Listings for land for sale, shops, houses and apartments for lease or rent",
      "Admin portal for posting and managing properties",
      "Ads posted by the admin are created on the main portal",
    ],
  },
  {
    id: "gym-management-app",
    title: "Gym Management App",
    category: "Mobile App",
    description: "Freelance React Native app for a gym client to register members, manage memberships, track expiries and renew or reassign plans, with each member's personal details stored securely in Firebase.",
    longDescription: "Built a gym management mobile app as a freelance project for a gym client, with React Native and Firebase. Staff register new members with their personal details and assign a membership plan. The app tracks each membership's expiry, flags members whose plans are about to run out, and lets staff renew the same plan or reassign a different one, keeping the member's full history. Member data lives in Firebase, so it stays in sync across the gym's devices.",
    image: "/images/projects/gym-management.webp",
    techStack: ["React Native", "Firebase"],
    featured: true,
    freelance: true,
    architecture: ["React Native app", "Firebase Auth", "Firestore (members & plans)", "Expiry tracking", "Renew / reassign"],
    highlights: [
      "Freelance project for a gym client",
      "Member registration with personal details",
      "Membership plans with expiry tracking",
      "Renew a plan or reassign a new one on expiry",
      "Data synced across devices with Firebase",
    ],
  },
  {
    id: "farmers-friend-website",
    title: "Farmers Friend Website",
    category: "Agriculture",
    description: "Empowering farmers with a digital marketplace to sell produce directly, access real-time market analytics, and connect with buyers in their communities.",
    longDescription: "Built a platform for farmers to showcase produce, manage listings, connect with buyers, and access farming resources, market analytics, and weather forecasts.",
    image: "/images/crop-field.webp",
    techStack: ["React.js", "Node.js", "TailwindCSS","TypeScript","Vercel"],
    liveUrl: "https://farmwise-hub.vercel.app/",
    githubUrl: "https://github.com/Sayednaayaab/farmwise-hub.git",
    featured: true,
    
    challenges: [
      "Building marketplace matching algorithms",
      "Real-time price updates and notifications",
      "Supporting multiple payment methods for farmers",
    ],
  },
]

export const blogPosts = [
  {
    id: 1,
    title: "Mastering React Hooks: A Complete Guide",
    excerpt: "Deep dive into useState, useEffect, useContext, and custom hooks with practical examples.",
    date: "2024-01-15",
    readTime: "8 min",
    category: "React",
    url: "#",
  },
  {
    id: 2,
    title: "Building Scalable APIs with Flask",
    excerpt: "Best practices for structuring Flask applications that can handle millions of requests.",
    date: "2024-01-08",
    readTime: "12 min",
    category: "Backend",
    url: "#",
  },
  {
    id: 3,
    title: "The Art of Clean Code",
    excerpt: "Principles and patterns for writing maintainable, readable code that stands the test of time.",
    date: "2023-12-20",
    readTime: "6 min",
    category: "Best Practices",
    url: "#",
  },
];

export const getFeaturedProjects = () => projects.filter(p => p.featured);
export const getAllProjects = () => projects;
export const getProjectById = (id: string) => projects.find(p => p.id === id);

