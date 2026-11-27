"use strict";

const { monsters, families, aliases, portraits } = window.ATLAS_DATA;
const locales = window.ATLAS_LOCALES;
const sheet = "https://docs.google.com/spreadsheets/d/1k0of6tzFyWNZJu2j9y4jkW6B-HXpEsSKYTFQu9DIK5g/edit";
const portraitSources = [
  { ids: portraits.illustratedGuide, extension: "png", url: "https://www.dragonquest-fan.com/forum/index.php?subjectID=14659" },
  { ids: portraits.mastersGuide, extension: "webp", url: "https://github.com/Lurpigi/DQMJ3P-Online#license-and-copyright" }
];
const portraitById = new Map(portraitSources.flatMap(source => source.ids.map(id => [id, source])));
const favicon = document.querySelector('link[rel="icon"]');
const defaultFavicon = { href: favicon.getAttribute("href"), type: favicon.type };
const defaultId = "gem-slime";
const languageKey = "atlas-language";
const ownedKey = "atlas-owned:";
const translations = new WeakMap();
let language = "en";
try {
  if (localStorage.getItem(languageKey) === "es") language = "es";
} catch {
  // Some browsers restrict storage when the atlas is opened as a local file.
}
const byId = new Map(monsters.map(monster => [monster.id, monster]));
const byName = new Map(monsters.map(monster => [fold(monster.name), monster]));
const searchNames = new Map(monsters.map(monster => [monster.id, [fold(monster.name)]]));
for (const monster of monsters) {
  const match = monster.name.match(/^(.*?) \(aka (.*?)\)$/i);
  if (match) {
    for (const alias of match.slice(1)) {
      const key = fold(alias);
      if (!byName.has(key)) byName.set(key, monster);
      searchNames.get(monster.id).push(key);
    }
  }
}
for (const [alias, name] of Object.entries(aliases)) {
  searchNames.get(byName.get(fold(name)).id).push(fold(alias));
}
const recipesByIngredient = indexRecipeUses();
const find = id => document.getElementById(id);
const search = find("search");
const familyFilter = find("family-filter");
const list = find("bestiary-list");
const view = find("monster-view");
const sidebar = document.querySelector(".sidebar");
const catalogToggle = find("mobile-catalog");
const languageSelector = find("language");
const collectionCount = find("collection-count");
const mobile = matchMedia("(max-width: 760px)");
let owned = loadCollection();
let active;
let results;

function fold(value) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replaceAll("δ", "delta").replace(/[^a-z0-9]+/g, " ").trim();
}

function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function t(key, ...values) {
  return locales[language][key].replace(/\{(\d+)\}/g, (_, index) => values[index]);
}

function bind(element, update) {
  element.dataset.localized = "";
  translations.set(element, update);
  update(element);
  return element;
}

function localized(tag, className, key, ...values) {
  return bind(el(tag, className), node => {
    node.textContent = typeof key === "function" ? key() : t(key, ...values);
  });
}

function familyName(family) {
  return (language === "en" ? locales.englishFamilies : families)[family];
}

function localizedHabitat(habitat) {
  return language === "es" ? locales.spanishHabitats[habitat] ?? habitat : habitat;
}

function localizedNote(note) {
  return language === "es" ? locales.spanishNotes[note] ?? note : note;
}

function monsterCount(count) {
  return t(count === 1 ? "monster" : "monsters", count.toLocaleString(language));
}

function setPageTitle() {
  document.title = (active ? active.name + " · " : "") + t("atlas");
}

function applyLanguage() {
  document.documentElement.lang = language;
  setPageTitle();
  for (const node of document.querySelectorAll("[data-localized]")) translations.get(node)(node);
}

function button(label, className, action) {
  const control = localized("button", className, label);
  control.type = "button";
  control.addEventListener("click", action);
  return control;
}

function href(label, url, className, external = false) {
  const link = el("a", className, label);
  link.href = url;
  if (external) {
    link.target = "_blank";
    link.rel = "noopener";
  }
  return link;
}

function loadCollection() {
  const collection = new Set();
  try {
    for (const { id } of monsters) {
      if (localStorage.getItem(ownedKey + id) === "1") collection.add(id);
    }
  } catch {
    // The collection is still usable during the visit if storage is restricted.
  }
  return collection;
}

function setOwned(id, checked) {
  if (checked) owned.add(id);
  else owned.delete(id);
}

function refreshCollection() {
  for (const checkbox of document.querySelectorAll("[data-owned-id]")) {
    checkbox.checked = owned.has(checkbox.dataset.ownedId);
  }
  translations.get(collectionCount)(collectionCount);
}

function collectionCheckbox(monster, className = "", showLabel = false) {
  const label = el("label", "owned-control " + className);
  const checkbox = el("input");
  checkbox.type = "checkbox";
  checkbox.dataset.ownedId = monster.id;
  checkbox.checked = owned.has(monster.id);
  bind(checkbox, node => {
    const description = t("ownMonster", monster.name);
    node.setAttribute("aria-label", description);
    node.title = description;
  });
  checkbox.addEventListener("change", () => {
    const checked = checkbox.checked;
    setOwned(monster.id, checked);
    try {
      if (checked) localStorage.setItem(ownedKey + monster.id, "1");
      else localStorage.removeItem(ownedKey + monster.id);
    } catch {
      // Keep the current visit in sync even when local storage is unavailable.
    }
    refreshCollection();
  });
  label.append(checkbox);
  if (showLabel) label.append(localized("span", "", "inCollection"));
  return label;
}

function chevron() {
  const icon = el("span", "chevron");
  icon.setAttribute("aria-hidden", "true");
  return icon;
}

function portraitPath(monsterId, source) {
  return "portraits/" + monsterId + "." + source.extension;
}

function addPortrait(container, monsterId, className, lazy = true) {
  const source = portraitById.get(monsterId);
  if (!source) return;
  const image = el("img", className);
  image.alt = "";
  image.decoding = "async";
  if (lazy) image.loading = "lazy";
  image.addEventListener("load", () => container.classList.add("portrait-ready"), { once: true });
  image.addEventListener("error", () => {
    container.classList.remove("portrait-ready");
    image.remove();
  }, { once: true });
  image.src = portraitPath(monsterId, source);
  container.append(image);
}

function familyIcon(family, monsterId) {
  const icon = el("span", "species-icon");
  if (family) icon.dataset.family = family;
  icon.setAttribute("aria-hidden", "true");
  addPortrait(icon, monsterId, "species-portrait");
  return icon;
}

function rankBadge(rank, className = "") {
  const badge = el("span", "rank " + className, rank);
  badge.dataset.rank = rank;
  return bind(badge, node => node.setAttribute("aria-label", t("rank", rank)));
}

function rowLink(monster, label = "sourceRow") {
  const link = href("", sheet + "#gid=0&range=B" + monster.row + ":I" + monster.row, "", true);
  return bind(link, node => { node.textContent = t(label); });
}

function setCatalog(open) {
  sidebar.classList.toggle("open", open);
  catalogToggle.setAttribute("aria-expanded", String(open));
}

function updateCatalog() {
  const query = fold(search.value);
  const terms = query.split(" ").filter(Boolean);
  const family = familyFilter.value;
  results = monsters.filter(monster => {
    if (family && monster.family !== family) return false;
    return searchNames.get(monster.id).some(name => terms.every(term => name.includes(term)));
  });
  if (query) {
    const score = monster => Math.min(...searchNames.get(monster.id).map(name =>
      name === query ? 0 : name.startsWith(query) ? 1 : 2));
    results.sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name, "en"));
  } else {
    const selected = results.findIndex(monster => monster.id === active?.id);
    if (selected > 0) results.unshift(...results.splice(selected, 1));
  }

  const fragment = document.createDocumentFragment();
  for (const monster of results) {
    const item = el("li", "catalog-entry");
    const link = href("", "#" + monster.id, "catalog-item");
    if (monster.id === active?.id) link.setAttribute("aria-current", "true");
    const text = el("span", "catalog-name");
    text.append(el("strong", "", monster.name), localized("small", "", () => familyName(monster.family)));
    link.append(familyIcon(monster.family, monster.id), text, rankBadge(monster.rank));
    link.addEventListener("click", () => {
      if (mobile.matches) setCatalog(false);
    });
    item.append(link, collectionCheckbox(monster));
    fragment.append(item);
  }
  list.replaceChildren(fragment);
  bind(find("search-status"), node => {
    node.textContent = results.length ? monsterCount(results.length) : t("noResults");
  });
}

function browseFamily(family) {
  search.value = "";
  familyFilter.value = family;
  setCatalog(true);
  updateCatalog();
  familyFilter.focus();
  sidebar.scrollIntoView({ block: "nearest" });
}

function selector(values, label, labelValue, onChange) {
  const shell = el("span", "select-shell");
  const select = el("select");
  bind(select, node => node.setAttribute("aria-label", t(label, labelValue)));
  for (const [index, value] of values.entries()) {
    const option = typeof value === "function" ? localized("option", "", value) : el("option", "", value);
    option.value = String(index);
    select.append(option);
  }
  select.addEventListener("change", () => onChange(Number(select.value)));
  shell.append(select);
  return shell;
}

function familyForIngredient(label) {
  if (!/ FAMILY$/i.test(label)) return null;
  const key = label.toUpperCase().replace(/ FAMILY$/, "");
  return key === "MATERIAL" ? "MATERIALS" : Object.hasOwn(families, key) ? key : null;
}

function identify(label) {
  const family = familyForIngredient(label);
  if (family) return { family };
  return { monster: byName.get(fold(aliases[label] ?? label)) };
}

function indexRecipeUses() {
  const index = new Map(monsters.map(monster => [monster.id, []]));
  for (const result of monsters) {
    for (const [recipeIndex, recipe] of result.recipes.entries()) {
      const ingredients = new Map();
      for (const slot of recipe) {
        const options = new Set(slot.map(label => identify(label).monster?.id));
        for (const id of options) {
          if (id === undefined) continue;
          ingredients.set(id, options.size === 1 || (ingredients.get(id) ?? false));
        }
      }
      for (const [id, required] of ingredients) {
        index.get(id).push({ result, recipeIndex, required });
      }
    }
  }
  return index;
}

function recipeText(recipe) {
  const names = recipe.map(slot => {
    const label = slot.map(ingredient => {
      const match = identify(ingredient);
      return match.family ? t("family", familyName(match.family)) : match.monster?.name ?? ingredient;
    }).join(t("either"));
    return slot.length > 1 && recipe.length === 2 ? "(" + label + ")" : label;
  });
  return recipe.length === 4
    ? "(" + names.slice(0, 2).join(" + ") + ") + (" + names.slice(2).join(" + ") + ")"
    : names.join(" + ");
}

function monsterReference({ id, name, family, rank, row }) {
  const source = portraitById.get(id);
  return {
    id, name, family, rank, row,
    portrait: source ? portraitPath(id, source) : undefined
  };
}

function downloadSynthesis(monster, synthesis) {
  const exportData = {
    version: 1,
    monster: monsterReference(monster),
    synthesis
  };
  const file = new Blob([JSON.stringify(exportData, null, 2) + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = href("", url);
  link.hidden = true;
  link.download = monster.id + "-synthesis.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function caption(monster, cycle) {
  if (cycle) return t("cycle");
  const parts = [];
  if (monster.recipes.length) parts.push(monster.recipes.length === 1 ? t("synthesis") : t("recipes", monster.recipes.length));
  if (monster.habitat) parts.push(localizedHabitat(monster.habitat));
  if (monster.medals) parts.push(t("medals", monster.medals));
  if (!parts.length) parts.push(t(monster.status ?? (monster.notes ? "seeAcquisition" : "noMethod")));
  return parts.join(" · ");
}

const expandable = new WeakMap();
let nodeCount = 0;

function ingredient(label, ancestors) {
  const { family, monster } = identify(label);
  nodeCount++;
  if (!monster) {
    const leaf = el("div", "node leaf");
    const summary = el("div", "node-summary");
    const content = el("div", "node-data");
    if (family) {
      content.append(
        localized("strong", "node-name", () => t("family", familyName(family))),
        localized("span", "node-caption", "familyIngredient"),
        button("seeFamily", "text-button", () => browseFamily(family))
      );
    } else {
      content.append(el("strong", "node-name", label), localized("span", "node-caption", "unresolved"));
    }
    summary.append(familyIcon(family), content);
    leaf.append(summary);
    return {
      element: leaf,
      snapshot: () => ({ label, family: family ?? undefined })
    };
  }

  const cycle = ancestors.has(monster.id);
  const card = el("div", "node-entry");
  const details = el("details", "node");
  const summary = el("summary", "node-summary");
  const data = el("span", "node-data");
  const name = el("span", "node-name", monster.name);
  name.append(rankBadge(monster.rank, "node-rank"));
  data.append(name, localized("span", "node-caption" + (cycle ? " cycle-note" : ""), () => caption(monster, cycle)));
  summary.append(familyIcon(monster.family, monster.id), data, chevron());
  details.append(summary);
  card.append(details, collectionCheckbox(monster, "node-owned"));
  let branch;

  function build() {
    if (details.children.length > 1) return;
    const body = el("div", "branch-body");
    const actions = el("div", "branch-actions");
    const openTree = href("", "#" + monster.id);
    actions.append(bind(openTree, node => { node.textContent = t("openTree"); }), rowLink(monster, "sourceBranch"));
    body.append(actions);
    if (monster.habitat) body.append(localized("p", "branch-detail", () => t("branchHabitat", localizedHabitat(monster.habitat))));
    if (monster.medals) body.append(localized("p", "branch-detail", () => t("branchReward", t("medals", monster.medals))));
    if (monster.status) body.append(localized("p", "branch-detail", monster.status));
    if (monster.notes) body.append(localized("p", "branch-detail", () => localizedNote(monster.notes)));
    if (fold(label) !== fold(monster.name)) body.append(localized("p", "branch-detail", "sourceIngredient", label));
    if (cycle) {
      body.append(localized("p", "branch-detail cycle-note", "cycleDetail"));
    } else if (monster.recipes.length) {
      branch = recipeEditor(monster, new Set([...ancestors, monster.id]));
      body.append(branch.element);
    }
    details.append(body);
  }

  if (monster.recipes.length && !cycle) {
    details.dataset.expandable = "";
    expandable.set(details, () => {
      build();
      details.open = true;
    });
  }
  details.addEventListener("toggle", () => {
    if (details.open) build();
  });
  return {
    element: card,
    snapshot() {
      if (details.open) build();
      return {
        label,
        monster: monsterReference(monster),
        circular: cycle || undefined,
        synthesis: details.open ? branch?.snapshot() : undefined
      };
    }
  };
}

function ingredientSlot(options, index, ancestors) {
  const slot = el("div", "slot");
  const content = el("div");
  let selected;
  let current;
  function render(choice) {
    selected = choice;
    current = ingredient(options[choice], ancestors);
    content.replaceChildren(current.element);
  }
  if (options.length > 1) {
    const wrap = el("div", "ingredient-select");
    wrap.append(localized("span", "", "alternative"), selector(
      options.map(option => {
        const match = identify(option);
        return match.family ? () => t("family", familyName(match.family)) : match.monster?.name ?? option;
      }),
      "ingredient",
      index + 1,
      render
    ));
    slot.append(wrap);
  }
  render(0);
  slot.append(content);
  return {
    element: slot,
    snapshot: () => ({ alternative: selected + 1, ...current.snapshot() })
  };
}

function recipeEditor(monster, ancestors, onChange) {
  const editor = el("div", "recipe-editor");
  const output = el("div");
  let selected;
  let slots;
  function render(index) {
    const recipe = monster.recipes[index];
    const diagram = el("div", "recipe-diagram");
    selected = index;
    slots = recipe.map((options, slot) => ingredientSlot(options, slot, ancestors));
    const elements = slots.map(slot => slot.element);
    if (elements.length === 4) {
      const pairs = el("div", "pairs");
      for (let i = 0; i < 2; i++) {
        const section = el("div", "pair");
        const members = el("div", "pair-children");
        members.append(...elements.slice(i * 2, i * 2 + 2));
        section.append(localized("p", "pair-title", "pair", i + 1), members);
        pairs.append(section);
      }
      diagram.append(pairs);
    } else {
      const ingredients = el("div", "ingredient-children");
      ingredients.toggleAttribute("data-reverse-colors", ancestors.size % 2 === 0);
      ingredients.append(...elements);
      diagram.append(ingredients);
    }
    output.replaceChildren(diagram);
    onChange?.(recipe);
  }
  if (monster.recipes.length > 1) {
    const choice = el("div", "recipe-select");
    choice.append(localized("span", "", "alternateRecipe"), selector(
      monster.recipes.map(recipe => () => recipeText(recipe)), "recipeFor", monster.name, render
    ));
    editor.append(choice);
  }
  render(0);
  editor.append(output);
  return {
    element: editor,
    snapshot: () => ({
      recipe: selected + 1,
      ingredients: slots.map(slot => slot.snapshot()),
      pairs: slots.length === 4 ? [[1, 2], [3, 4]] : undefined
    })
  };
}

function getHero(monster) {
  const hero = el("section", "hero");
  const info = el("div");
  info.append(localized("span", "eyebrow", () => t("family", familyName(monster.family))), el("h2", "", monster.name));
  const meta = el("div", "hero-meta");
  meta.append(localized("span", "pill", "rank", monster.rank));
  if (monster.status) meta.append(localized("span", "", monster.status));
  meta.append(collectionCheckbox(monster, "hero-owned", true));
  info.append(meta);
  const art = el("div", "hero-mark");
  art.setAttribute("aria-hidden", "true");
  const crystal = el("div", "crystal");
  for (let i = 0; i < 5; i++) crystal.append(el("span"));
  art.append(crystal, el("span", "spark spark-a"), el("span", "spark spark-b"));
  addPortrait(art, monster.id, "hero-portrait", false);
  hero.append(info, art);
  return hero;
}

function treeSection(monster) {
  const section = el("section");
  const head = el("div", "section-head");
  head.append(localized("h3", "", "recipe"));
  section.append(head);
  if (!monster.recipes.length) {
    section.append(localized("p", "tree-hint", "noRecipe"));
    return section;
  }
  const root = el("div", "root-recipe");
  const tools = el("div", "tree-tools");
  let fourParents = false;
  let reachedLimit = false;
  const hint = localized("p", "tree-hint", () => t(fourParents ? "fourParents" : "twoParents"));
  const message = localized("p", "tree-message", () => reachedLimit ? t("expansionLimit") : "");
  message.setAttribute("role", "status");

  function showExpansionLimit(value) {
    reachedLimit = value;
    translations.get(message)(message);
  }

  function showHint(recipe) {
    fourParents = recipe.length === 4;
    showExpansionLimit(false);
    translations.get(hint)(hint);
  }

  function expandAll() {
    const maximumNewNodes = 240;
    const initialCount = nodeCount;
    const queue = [...root.querySelectorAll(".node[data-expandable]")].filter(node => !node.parentElement.closest(".node"));
    for (let position = 0; position < queue.length; position++) {
      const branch = queue[position];
      if (!branch.open) {
        if (nodeCount - initialCount >= maximumNewNodes) {
          showExpansionLimit(true);
          return;
        }
        expandable.get(branch)();
      }
      queue.push(...[...branch.querySelectorAll(".node[data-expandable]")].filter(child => child.parentElement.closest(".node") === branch));
    }
    showExpansionLimit(false);
  }

  function collapseAll() {
    for (const branch of root.querySelectorAll("details[open]")) branch.open = false;
    showExpansionLimit(false);
  }

  const editor = recipeEditor(monster, new Set([monster.id]), showHint);
  tools.append(
    button("expand", "button", expandAll),
    button("collapse", "button secondary", collapseAll),
    button("exportJson", "button secondary", () => downloadSynthesis(monster, editor.snapshot()))
  );
  head.append(tools);
  root.append(editor.element);
  section.append(hint, root, message);
  return section;
}

function method(title, description, className = "") {
  const card = el("div", "method " + className);
  card.append(localized("strong", "", title));
  if (description) card.append(localized("p", "", description));
  return card;
}

function getAcquisition(monster) {
  const methods = [];
  if (monster.medals) {
    const medals = method(() => t("medals", monster.medals), "medalReward", "medals");
    const details = el("details");
    details.append(
      localized("summary", "", "medalLocations"),
      localized("p", "", "medalDetails")
    );
    medals.append(details);
    methods.push(medals);
  }
  const note = monster.notes && (() => localizedNote(monster.notes));
  if (monster.habitat) methods.push(method("habitat", () => localizedHabitat(monster.habitat)));
  if (monster.status && monster.status !== "unique") methods.push(method(monster.status, note));
  else if (note) methods.push(method("sourceNotes", note));
  if (!methods.length) return null;
  const section = el("section");
  const head = el("div", "section-head");
  head.append(localized("h3", "", monster.recipes.length ? "otherAcquisition" : "acquisition"));
  const cards = el("div", "acquisition");
  cards.append(...methods);
  section.append(head, cards);
  return section;
}

function recipeUsesSection(monster) {
  const section = el("section");
  const head = el("div", "section-head");
  head.append(localized("h3", "", "recipeUses"));
  section.append(head);
  const uses = recipesByIngredient.get(monster.id);
  if (!uses.length) {
    section.append(localized("p", "tree-hint", "noRecipeUses"));
    return section;
  }

  const list = el("ul", "recipe-uses");
  for (const { result, recipeIndex, required } of uses) {
    const item = el("li");
    const link = href("", "#" + result.id, "recipe-use");
    const text = el("div");
    const role = required ? "requiredIngredient" : "optionalIngredient";
    const meta = localized("span", "recipe-use-role", () => {
      const label = t(role);
      return result.recipes.length > 1 ? t("recipeNumber", recipeIndex + 1) + " · " + label : label;
    });
    text.append(
      el("strong", "recipe-use-name", result.name),
      meta,
      localized("p", "recipe-use-formula", () => recipeText(result.recipes[recipeIndex]))
    );
    link.append(familyIcon(result.family, result.id), text);
    item.append(link);
    list.append(item);
  }
  section.append(list);
  return section;
}

function loadTarget(event) {
  const id = location.hash.slice(1);
  const target = byId.get(id) ?? (active && id === "main" ? active : byId.get(defaultId));
  if (active?.id === target.id) return;
  active = target;
  setPageTitle();
  const source = portraitById.get(target.id);
  favicon.type = source ? "image/" + source.extension : defaultFavicon.type;
  favicon.href = source ? portraitPath(target.id, source) : defaultFavicon.href;
  nodeCount = 0;
  view.replaceChildren(getHero(target), treeSection(target));
  const acquisition = getAcquisition(target);
  if (acquisition) view.append(acquisition);
  view.append(recipeUsesSection(target));
  const footer = el("p", "monster-source");
  footer.append(rowLink(target));
  if (source) {
    const credit = href("", source.url, "", true);
    footer.append(" · ", bind(credit, node => { node.textContent = t("portraitSource"); }));
  }
  view.append(footer);
  if (event && byId.has(id)) {
    const title = view.querySelector("h2");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  updateCatalog();
}

for (const node of document.querySelectorAll("[data-copy]")) {
  bind(node, element => { element.textContent = t(element.dataset.copy); });
}
bind(document.querySelector('meta[name="description"]'), node => { node.content = t("description"); });
bind(search, node => { node.placeholder = t("searchPlaceholder"); });
bind(familyFilter, node => node.setAttribute("aria-label", t("familyFilter")));
for (const id of Object.keys(families)) {
  const option = localized("option", "", () => familyName(id));
  option.value = id;
  familyFilter.append(option);
}
bind(find("catalog-size"), node => { node.textContent = monsterCount(monsters.length); });
bind(collectionCount, node => {
  node.textContent = t("collectionCount", owned.size.toLocaleString(language), monsters.length.toLocaleString(language));
});
languageSelector.value = language;
languageSelector.addEventListener("change", () => {
  language = languageSelector.value;
  try {
    localStorage.setItem(languageKey, language);
  } catch {
    // Switching still works for the current visit without storage.
  }
  applyLanguage();
});
applyLanguage();
search.addEventListener("focus", () => setCatalog(true));
search.addEventListener("input", () => {
  setCatalog(true);
  updateCatalog();
});
search.addEventListener("keydown", event => {
  if (event.key !== "Enter" || !results.length) return;
  location.hash = results[0].id;
  if (mobile.matches) {
    setCatalog(false);
    search.blur();
  }
});
familyFilter.addEventListener("change", updateCatalog);
catalogToggle.addEventListener("click", () => setCatalog(!sidebar.classList.contains("open")));
document.addEventListener("keydown", event => {
  if (event.key === "/" && !event.altKey && !event.metaKey && !event.ctrlKey
    && !event.target.closest("input, textarea, select, [contenteditable]")) {
    event.preventDefault();
    search.focus();
  }
});
window.addEventListener("hashchange", loadTarget);
window.addEventListener("storage", event => {
  if (event.storageArea !== localStorage) return;
  if (event.key === null) {
    owned = loadCollection();
  } else if (event.key.startsWith(ownedKey)) {
    const id = event.key.slice(ownedKey.length);
    if (!byId.has(id)) return;
    setOwned(id, localStorage.getItem(event.key) === "1");
  } else {
    return;
  }
  refreshCollection();
});
loadTarget();

