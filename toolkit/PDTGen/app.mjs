import * as XLSX from "./node_modules/xlsx/xlsx.mjs";
import * as cpexcel from "./node_modules/xlsx/dist/cpexcel.full.mjs";

XLSX.set_cptable(cpexcel);

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const TOOL_FILTER_STORAGE_KEY = "pdtgen.tool-filters.v1";
const PDT_HEADERS = [
  "PDT Enable",
  "PDT Curve Name",
  "PDT Mnemonic",
  "PDT Time Map",
  "PDT Depth Map",
  "PDT RT Var Map",
  "PDT Time Map2",
  "PDT Depth Map2",
  "PDT RT Var Map2",
  "PDTLongMnemonic",
  "Group",
  "PDTRemark",
];

function requiredText(value, label) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${label} deve ser um texto não vazio.`);
  }
  return value.trim();
}

function optionalText(value, label) {
  if (value === undefined || value === null || value === "") {
    return "";
  }
  if (typeof value !== "string") {
    throw new Error(`${label} deve ser um texto.`);
  }
  return value.trim();
}

export function parseCatalog(jsonText) {
  let source;
  try {
    source = JSON.parse(jsonText);
  } catch (error) {
    throw new Error(`JSON inválido: ${error.message}`);
  }

  if (!isRecord(source)) {
    throw new Error("A raiz do JSON deve ser um objeto.");
  }

  const runName = requiredText(source.DescRun, "DescRun");
  if (!Array.isArray(source.category)) {
    throw new Error("category deve ser uma lista.");
  }

  const categories = source.category.map((entry, categoryIndex) => {
    const categoryLabel = `Categoria ${categoryIndex + 1}`;
    if (!isRecord(entry)) {
      throw new Error(`${categoryLabel} deve ser um objeto.`);
    }

    const name = requiredText(entry.name, `${categoryLabel}: name`);
    if (!Array.isArray(entry.tools)) {
      throw new Error(`${categoryLabel}: tools deve ser uma lista.`);
    }

    const tools = entry.tools.map((tool, toolIndex) => {
      const toolLabel = `${categoryLabel}, ferramenta ${toolIndex + 1}`;
      if (!isRecord(tool)) {
        throw new Error(`${toolLabel} deve ser um objeto.`);
      }

      const name = requiredText(tool.name, `${toolLabel}: name`);
      if (!Array.isArray(tool.curves)) {
        throw new Error(`${toolLabel}: curves deve ser uma lista.`);
      }

      const curves = tool.curves.map((curve, curveIndex) => {
        const curveLabel = `${toolLabel}, curva ${curveIndex + 1}`;
        if (!isRecord(curve)) {
          throw new Error(`${curveLabel} deve ser um objeto.`);
        }

        return {
          name: requiredText(curve.name, `${curveLabel}: name`),
          record: optionalText(curve.record, `${curveLabel}: record`),
          variable: optionalText(curve.variable, `${curveLabel}: variable`),
          mnemonic: optionalText(curve.mnemonic, `${curveLabel}: mnemonic`),
          description: optionalText(curve.description, `${curveLabel}: description`),
          unit: optionalText(curve.unit, `${curveLabel}: unit`),
        };
      });

      return {
        name,
        curves,
      };
    });

    return { name, tools };
  });

  return { runName, categories };
}

export function getVisibleToolGroups(catalog, selectedToolKeys = new Set()) {
  const showAllTools = selectedToolKeys.size === 0;
  return catalog.categories.flatMap((category, categoryIndex) => {
    const tools = category.tools
      .map((tool, toolIndex) => ({ tool, toolIndex }))
      .filter(({ toolIndex }) => showAllTools || selectedToolKeys.has(`${categoryIndex}:${toolIndex}`));

    return tools.length > 0 ? [{ category, categoryIndex, tools }] : [];
  });
}

function getCurveKey(categoryIndex, toolIndex, curveIndex) {
  return `${categoryIndex}:${toolIndex}:${curveIndex}`;
}

function buildPdtRows(catalog, selectedCurveKeys) {
  const rows = [PDT_HEADERS];

  catalog.categories.forEach((category, categoryIndex) => {
    category.tools.forEach((tool, toolIndex) => {
      tool.curves.forEach((curve, curveIndex) => {
        if (!selectedCurveKeys.has(getCurveKey(categoryIndex, toolIndex, curveIndex))) {
          return;
        }

        const timeMap = `0 | Desc Run Time | ${catalog.runName} | ${curve.record} | ${curve.variable} | | `;
        const depthMap = `0 | Desc Run Depth | ${catalog.runName} | ${curve.record} | ${curve.variable} | | `;
        rows.push([
          1,
          curve.name,
          "",
          timeMap,
          depthMap,
          null,
          null,
          null,
          null,
          curve.mnemonic,
          "Other",
          `${category.name} (${curve.unit})`,
        ]);
      });
    });
  });

  return rows;
}

export function buildPdtXls(catalog, selectedCurveKeys) {
  const workbook = XLSX.utils.book_new();
  const rows = buildPdtRows(catalog, selectedCurveKeys);
  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  rows.forEach((row, rowIndex) => {
    row.forEach((_, columnIndex) => {
      const address = XLSX.utils.encode_cell({ r: rowIndex, c: columnIndex });
      const cell = worksheet[address];
      if (cell) {
        cell.z = cell.t === "n" ? "0" : "@";
      }
    });
  });
  XLSX.utils.book_append_sheet(workbook, worksheet, "PublicDataTable");
  return XLSX.write(workbook, { bookType: "xls", type: "array" });
}

function renderEmptyState(container, title, description) {
  const empty = document.createElement("div");
  empty.className = "empty-state";
  const heading = document.createElement("strong");
  heading.textContent = title;
  const message = document.createElement("span");
  message.textContent = description;
  empty.append(heading, message);
  container.replaceChildren(empty);
}

function initializeApp() {
  const filters = document.querySelector("#tool-filters");
  const content = document.querySelector("#catalog-content");
  const status = document.querySelector("#status-message");
  const descriptorDepth = document.querySelector("#descriptor-depth");
  const descriptorTime = document.querySelector("#descriptor-time");
  const exportButton = document.querySelector("#export-pdt");
  const selectedToolKeys = new Set();
  const selectedCurveKeys = new Set();
  let catalog = null;

  function setStatus(message = "", kind = "info") {
    status.textContent = message;
    status.dataset.kind = kind;
  }

  function renderDescriptors() {
    descriptorDepth.value = catalog.runName;
    descriptorTime.value = catalog.runName;
  }

  function updateExportButton() {
    exportButton.disabled = selectedCurveKeys.size === 0;
  }

  function downloadSelectedCurves() {
    if (selectedCurveKeys.size === 0) {
      return;
    }

    const xlsData = buildPdtXls(catalog, selectedCurveKeys);
    const blob = new Blob([xlsData], { type: "application/vnd.ms-excel" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const now = new Date();
    const pad = (value) => String(value).padStart(2, "0");
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;

    anchor.href = objectUrl;
    anchor.download = `PDTGen - ${timestamp}.xls`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  exportButton.addEventListener("click", downloadSelectedCurves);

  function loadSavedToolFilters() {
    let storedValue;
    try {
      storedValue = window.localStorage.getItem(TOOL_FILTER_STORAGE_KEY);
    } catch (error) {
      const details = error instanceof Error ? error.message : "Erro desconhecido.";
      return `Não foi possível acessar os filtros salvos. ${details}`;
    }

    if (storedValue === null) {
      return "";
    }

    let savedFilters;
    try {
      savedFilters = JSON.parse(storedValue);
    } catch (error) {
      const details = error instanceof Error ? error.message : "JSON inválido.";
      return `Os filtros salvos estão inválidos e foram ignorados. ${details}`;
    }

    if (!isRecord(savedFilters) || Object.values(savedFilters).some((tools) => (
      !Array.isArray(tools) || !tools.every((toolName) => typeof toolName === "string")
    ))) {
      return "Os filtros salvos têm formato inválido e foram ignorados.";
    }

    Object.entries(savedFilters).forEach(([categoryName, toolNames]) => {
      const categoryIndex = catalog.categories.findIndex((category) => category.name === categoryName);
      if (categoryIndex === -1) {
        return;
      }

      toolNames.forEach((toolName) => {
        const toolIndex = catalog.categories[categoryIndex].tools.findIndex((tool) => tool.name === toolName);
        if (toolIndex === -1) {
          return;
        }
        selectedToolKeys.add(`${categoryIndex}:${toolIndex}`);
      });
    });

    return "";
  }

  function saveToolFilters() {
    const savedFilters = {};
    catalog.categories.forEach((category, categoryIndex) => {
      const selectedNames = category.tools
        .filter((_, toolIndex) => selectedToolKeys.has(`${categoryIndex}:${toolIndex}`))
        .map((tool) => tool.name);
      if (selectedNames.length > 0) {
        savedFilters[category.name] = selectedNames;
      }
    });

    try {
      window.localStorage.setItem(TOOL_FILTER_STORAGE_KEY, JSON.stringify(savedFilters));
      setStatus("");
    } catch (error) {
      const details = error instanceof Error ? error.message : "Erro desconhecido.";
      setStatus(`Os filtros foram aplicados, mas não puderam ser salvos. ${details}`, "error");
    }
  }

  function renderFilters() {
    const fragment = document.createDocumentFragment();
    catalog.categories.forEach((category, categoryIndex) => {
      const fieldset = document.createElement("fieldset");
      fieldset.className = "tool-filter-group";
      const legend = document.createElement("legend");
      legend.textContent = category.name;
      const options = document.createElement("div");
      options.className = "tool-filter-options";

      category.tools.forEach((tool, toolIndex) => {
        const label = document.createElement("label");
        label.className = "tool-filter-option";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = `${categoryIndex}:${toolIndex}`;
        checkbox.checked = selectedToolKeys.has(checkbox.value);
        const name = document.createElement("span");
        name.textContent = tool.name;
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) {
            selectedToolKeys.add(checkbox.value);
          } else {
            selectedToolKeys.delete(checkbox.value);
          }
          saveToolFilters();
          renderCatalog();
        });
        label.append(checkbox, name);
        options.append(label);
      });

      fieldset.append(legend, options);
      fragment.append(fieldset);
    });
    filters.replaceChildren(fragment);
  }

  function renderCatalog() {
    updateExportButton();
    const visibleGroups = getVisibleToolGroups(catalog, selectedToolKeys);
    const totalCurves = visibleGroups.reduce(
      (total, group) => total + group.tools.reduce((toolTotal, { tool }) => toolTotal + tool.curves.length, 0),
      0,
    );

    if (totalCurves === 0) {
      renderEmptyState(
        content,
        "No curves match these filters",
        "Choose one or more tools above to show their curves.",
      );
      return;
    }

    const fragment = document.createDocumentFragment();
    visibleGroups.forEach(({ category, categoryIndex, tools }) => {
      const section = document.createElement("section");
      section.className = "category-section";
      const heading = document.createElement("div");
      heading.className = "category-heading";
      const title = document.createElement("h3");
      title.textContent = category.name;
      heading.append(title);

      const wrapper = document.createElement("div");
      wrapper.className = "table-scroll";
      const table = document.createElement("table");
      table.className = "tool-table";
      const caption = document.createElement("caption");
      caption.textContent = `Curves in ${category.name}`;
      caption.className = "visually-hidden";
      const thead = document.createElement("thead");
      const headerRow = document.createElement("tr");
      ["Tool / Mnemonic", "Curve Name", "Record", "Variable", "Description", "Unit"].forEach((label) => {
        const header = document.createElement("th");
        header.scope = "col";
        header.textContent = label;
        headerRow.append(header);
      });
      thead.append(headerRow);
      table.append(caption, thead);
      tools.forEach(({ tool, toolIndex }) => {
        if (tool.curves.length === 0) {
          return;
        }

        const tbody = document.createElement("tbody");
        tbody.className = "tool-group";
        const parentRow = document.createElement("tr");
        parentRow.className = "tool-parent-row";
        const parentCell = document.createElement("th");
        parentCell.scope = "rowgroup";
        parentCell.colSpan = 6;
        const parentLabel = document.createElement("label");
        parentLabel.className = "hierarchy-choice";
        const parentCheckbox = document.createElement("input");
        parentCheckbox.type = "checkbox";
        parentCheckbox.className = "hierarchy-checkbox tool-checkbox";
        parentCheckbox.setAttribute("aria-label", `Select all curves for ${tool.name}`);
        const parentName = document.createElement("span");
        parentName.textContent = tool.name;
        parentLabel.append(parentCheckbox, parentName);
        parentCell.append(parentLabel);
        parentRow.append(parentCell);
        tbody.append(parentRow);

        const curveCheckboxes = [];
        const curveKeys = [];
        tool.curves.forEach((curve, curveIndex) => {
          const row = document.createElement("tr");
          row.className = "curve-row";
          const curveCell = document.createElement("th");
          curveCell.scope = "row";
          const curveLabel = document.createElement("label");
          curveLabel.className = "hierarchy-choice curve-choice";
          const checkbox = document.createElement("input");
          checkbox.type = "checkbox";
          checkbox.className = "hierarchy-checkbox curve-checkbox";
          checkbox.value = curve.mnemonic || curve.name;
          checkbox.setAttribute("aria-label", `Select ${curve.mnemonic || curve.name} curve for ${tool.name}`);
          const curveKey = getCurveKey(categoryIndex, toolIndex, curveIndex);
          checkbox.checked = selectedCurveKeys.has(curveKey);
          curveCheckboxes.push(checkbox);
          curveKeys.push(curveKey);
          const curveMnemonic = document.createElement("span");
          curveMnemonic.textContent = curve.mnemonic || curve.name;
          curveLabel.append(checkbox, curveMnemonic);
          curveCell.append(curveLabel);

          const nameCell = document.createElement("td");
          nameCell.textContent = curve.name;
          row.append(curveCell, nameCell);
          [
            curve.record,
            curve.variable,
            curve.description,
            curve.unit,
          ].forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value || "—";
            row.append(cell);
          });
          tbody.append(row);
        });
        const checkedCount = curveKeys.filter((key) => selectedCurveKeys.has(key)).length;
        parentCheckbox.checked = checkedCount === curveKeys.length;
        parentCheckbox.indeterminate = checkedCount > 0 && checkedCount < curveKeys.length;
        parentCheckbox.addEventListener("change", () => {
          curveKeys.forEach((key, index) => {
            if (parentCheckbox.checked) {
              selectedCurveKeys.add(key);
            } else {
              selectedCurveKeys.delete(key);
            }
            curveCheckboxes[index].checked = parentCheckbox.checked;
          });
          parentCheckbox.indeterminate = false;
          updateExportButton();
        });
        curveCheckboxes.forEach((checkbox, index) => {
          checkbox.addEventListener("change", () => {
            if (checkbox.checked) {
              selectedCurveKeys.add(curveKeys[index]);
            } else {
              selectedCurveKeys.delete(curveKeys[index]);
            }
            const selectedCount = curveCheckboxes.filter((item) => item.checked).length;
            parentCheckbox.checked = selectedCount === curveCheckboxes.length;
            parentCheckbox.indeterminate = selectedCount > 0 && selectedCount < curveCheckboxes.length;
            updateExportButton();
          });
        });
        table.append(tbody);
      });

      wrapper.append(table);
      section.append(heading, wrapper);
      fragment.append(section);
    });
    content.replaceChildren(fragment);
  }

  renderEmptyState(content, "Carregando catálogo", "Lendo as ferramentas de data.json.");
  setStatus("Carregando data.json...");

  fetch(new URL("./data.json", import.meta.url))
    .then((response) => {
      if (!response.ok) {
        throw new Error(`O servidor respondeu com status ${response.status}.`);
      }
      return response.text();
    })
    .then((text) => {
      catalog = parseCatalog(text);
      const savedFilterMessage = loadSavedToolFilters();
      renderFilters();
      renderDescriptors();
      setStatus(savedFilterMessage);
      renderCatalog();
    })
    .catch((error) => {
      setStatus(`Não foi possível carregar data.json. ${error.message}`, "error");
      renderEmptyState(content, "Catálogo indisponível", "Verifique data.json e recarregue a página.");
    });
}

if (typeof document !== "undefined") {
  initializeApp();
}
