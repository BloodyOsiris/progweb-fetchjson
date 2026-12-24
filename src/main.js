import { getNode, getNodes, cloneTemplate, forEach, on } from "./utils/dom.js";
import { loadJson, loadJsonUrls } from "./utils/fetch.js";

// Thème de l'OS si rien n'est enregistré (media query en JavaScript)
function themeParDefaut() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

// Applique un thème sur la page ET l'enregistre
function appliquerTheme(theme) {
  document.body.dataset.theme = theme;
  localStorage.setItem("theme", theme);
}

// Au démarrage : thème enregistré, sinon celui de l'OS
const themeEnregistre = localStorage.getItem("theme");
appliquerTheme(themeEnregistre ?? themeParDefaut());

// Au clic : on passe à l'autre thème
on("#theme-toggle", "click", () => {
  const actuel = document.body.dataset.theme;
  appliquerTheme(actuel === "dark" ? "light" : "dark");
});

const loader = getNode("#fetch-loader");
let enCours = 0; // nombre de chargements en cours

async function avecLoader(promesse) {
  enCours++;
  loader.hidden = false;
  try {
    return await promesse;
  } finally {
    enCours--;
    if (enCours === 0) loader.hidden = true;
  }
}

const data = await avecLoader(loadJson("https://swapi.dev/api/films/"));

// 1. On garde uniquement le tableau des films, trié par numéro d'épisode
const films = data.results.toSorted((a, b) => a.episode_id - b.episode_id);

// 2. Pour chaque film : on clone le template, on le remplit, on l'ajoute à la page
for (const film of films) {
  const movie = cloneTemplate("#movie-template");

  getNode(".movie-episode", movie).textContent = film.episode_id;
  getNode(".movie-name", movie).textContent = film.title;
  movie.dataset.movieId = film.episode_id;

  getNode("#movies").append(movie);
}

on(".btn-planets", "click", async (btn) => {
  // 1. Retrouver le film : l'<article class="movie"> qui contient le bouton
  const movie = btn.closest(".movie");
  const list = getNode(".planets", movie);

  // Déjà chargées ? On affiche ou on cache, et on s'arrête là
  if (list.children.length > 0) {
    list.hidden = !list.hidden;
    return;
  }
  const id = Number(movie.dataset.movieId);
  const film = films.find((f) => f.episode_id === id);

  // 2. Désactiver le bouton pendant le chargement (évite les doubles clics)
  btn.disabled = true;

  // 3. Charger toutes les planètes du film, puis les trier par nom
  const planets = await avecLoader(loadJsonUrls(film.planets));
  const sorted = planets.toSorted((a, b) => a.name.localeCompare(b.name));

  // 4. Pour chaque planète : cloner le template et le remplir
  for (const planet of sorted) {
    const li = cloneTemplate("#planet-template");
    getNode(".planet-name", li).textContent = planet.name;
    getNode(".planet-climate", li).textContent = planet.climate;
    getNode(".planet-diameter", li).textContent = planet.diameter;
    list.append(li);
  }

  // 5. Réactiver le bouton
  btn.disabled = false;
});
