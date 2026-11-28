// Preenche a seção "Atividade recente" dos dois READMEs com os repositórios públicos que receberam push
// mais recentemente e têm o tópico "portfolio". Só reescreve o trecho entre os marcadores <!-- recentes:inicio ... --> e <!-- recentes:fim -->.
//
// Uso local: node .github/scripts/recentes.mjs   (GITHUB_TOKEN é opcional)

import { readFile, writeFile } from "node:fs/promises";

const USER = "eliseu01";
const LIMIT = 4;
// Mesmo critério do portfólio: só entra o que tem o tópico "portfolio". Um tópico controla os dois lugares.
const TOPIC = "portfolio";

const headers = { Accept: "application/vnd.github+json", "User-Agent": "profile-recentes" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const res = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner&sort=pushed`, { headers });
if (!res.ok) {
  console.error(`GitHub respondeu ${res.status}: ${await res.text()}`);
  process.exit(1);
}

const repos = (await res.json())
  .filter((r) => !r.private && !r.fork && !r.archived && r.topics?.includes(TOPIC))
  .slice(0, LIMIT);

// Só mês e ano: a seção muda quando um projeto novo entra na lista ou vira o mês, não a cada push.
const month = (iso, lang) =>
  new Date(iso).toLocaleDateString(lang === "pt" ? "pt-BR" : "en-US", {
    month: "short",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
  });

const files = [
  { path: "README.md", lang: "en", updated: "updated" },
  { path: "README.pt-BR.md", lang: "pt", updated: "atualizado em" },
];

const START = /<!-- recentes:inicio[^>]*-->/;
const END = "<!-- recentes:fim -->";

for (const f of files) {
  const url = new URL(`../../${f.path}`, import.meta.url);
  const text = await readFile(url, "utf8");
  const start = text.match(START);
  const end = text.indexOf(END);
  if (!start || end < 0) throw new Error(`Marcadores não encontrados em ${f.path}`);

  const lines = repos.map((r) => {
    const parts = [`[${r.name}](${r.html_url})`, r.language, `${f.updated} ${month(r.pushed_at, f.lang)}`];
    return `- ${parts.filter(Boolean).join(" · ")}`;
  });

  const before = text.slice(0, start.index + start[0].length);
  const after = text.slice(end);
  await writeFile(url, `${before}\n${lines.join("\n")}\n${after}`);
}

console.log(`Atividade recente: ${repos.map((r) => r.name).join(", ")}`);
