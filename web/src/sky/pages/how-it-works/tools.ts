import type { LOGOS } from "./logos";

type Group = {
  id: "frontend" | "backend" | "data" | "ai" | "infra";
  items: { name: string; role: string; logos: (keyof typeof LOGOS)[]; paused?: true }[];
};

/** Every tool the site is built with, in five groups. What each is for: `HowItWorks.stack_…`.
 *  `paused`: in the code, but nothing runs through it today. Only the technical version names it, and says so. */
export const TOOLS: Group[] = [
  {
    id: "frontend",
    items: [
      { name: "Next.js 16", role: "stack_frontend_nextjs", logos: ["nextdotjs"] },
      { name: "React 19", role: "stack_frontend_react", logos: ["react"] },
      { name: "Tailwind v4", role: "stack_frontend_tailwind", logos: ["tailwindcss"] },
      { name: "next-intl v4", role: "stack_frontend_intl", logos: [] },
      { name: "Auth.js v5", role: "stack_frontend_auth", logos: [] },
      { name: "Drizzle ORM", role: "stack_frontend_drizzle", logos: ["drizzle"] },
      { name: "lucide-react", role: "stack_frontend_lucide", logos: ["lucide"] },
    ],
  },
  {
    id: "backend",
    items: [
      { name: "FastAPI", role: "stack_backend_fastapi", logos: ["fastapi"] },
      { name: "SQLAlchemy 2.0", role: "stack_backend_sqla", logos: ["sqlalchemy"] },
      { name: "Alembic", role: "stack_backend_alembic", logos: [] },
      { name: "Celery + Redis", role: "stack_backend_celery", logos: ["celery", "redis"] },
      { name: "uv (Astral)", role: "stack_backend_uv", logos: ["uv"] },
      { name: "Pydantic v2", role: "stack_backend_pydantic", logos: ["pydantic"] },
      { name: "structlog", role: "stack_backend_structlog", logos: [] },
    ],
  },
  {
    id: "data",
    items: [
      { name: "PostgreSQL 16", role: "stack_data_pg", logos: ["postgresql"] },
      { name: "Qdrant", role: "stack_data_qdrant", logos: ["qdrant"] },
      { name: "Redis", role: "stack_data_redis", logos: ["redis"] },
    ],
  },
  {
    id: "ai",
    items: [
      { name: "OpenAI Embeddings", role: "stack_ai_openai", logos: ["openai"] },
      { name: "Anthropic Claude", role: "stack_ai_anthropic", logos: ["claude"] },
      { name: "trafilatura", role: "stack_ai_trafilatura", logos: [] },
    ],
  },
  {
    id: "infra",
    items: [
      { name: "Docker Compose", role: "stack_infra_docker", logos: ["docker"] },
      { name: "IDCloudHost VPS", role: "stack_infra_vps", logos: [] },
      { name: "Resend", role: "stack_infra_resend", logos: ["resend"] },
      { name: "Apify", role: "stack_infra_apify", logos: [], paused: true },
      { name: "YouTube Data API v3", role: "stack_infra_youtube", logos: ["youtube"] },
    ],
  },
];

/** The tools at work today: the stars, and the number in their headline. */
export const TOOLS_IN_USE = TOOLS.map((group) => ({
  ...group,
  items: group.items.filter((tool) => !tool.paused),
}));
