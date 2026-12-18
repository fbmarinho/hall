import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import * as XLSX from "xlsx";
import { buildPdtXls, getVisibleToolGroups, parseCatalog } from "../app.mjs";

const source = await readFile(new URL("../data.json", import.meta.url), "utf8");

test("contains the workbook categories and all curve records", () => {
  const catalog = parseCatalog(source);

  assert.equal(catalog.runName, "MWD_DRILLING_RT");
  assert.deepEqual(catalog.categories.map((category) => category.name), [
    "Gamma",
    "AT BIT",
    "RESISTIVITY",
    "SONIC",
    "RESONANCE",
    "DENSITY",
    "POROSITY",
    "CALIPER",
    "IMAGES",
  ]);
  const totalCurves = catalog.categories.reduce(
    (total, category) => total + category.tools.reduce((toolTotal, tool) => toolTotal + tool.curves.length, 0),
    0,
  );
  assert.equal(totalCurves, 136);

  const gamma = catalog.categories[0];
  assert.equal(gamma.tools.length, 3);
  const dgr = gamma.tools.find((tool) => tool.name === "DGR");
  assert.ok(dgr);
  assert.equal(dgr.curves.length, 2);
  assert.deepEqual(dgr.curves[0], {
    name: "Gamma Ray",
    mnemonic: "SGRC",
    record: "DGR",
    description: "Realtime",
    variable: "Gamma Ray",
    unit: "API",
  });

  const resistivity = catalog.categories.find((category) => category.name === "RESISTIVITY");
  assert.ok(resistivity);
  assert.equal(resistivity.tools.reduce((total, tool) => total + tool.curves.length, 0), 106);
  assert.equal(resistivity.tools.find((tool) => tool.name === "ADR").curves[0].mnemonic, "RTH16P");
  let phaseCount = 0;
  for (const tool of resistivity.tools) {
    let attenuationStarted = false;
    for (const curve of tool.curves) {
      if (curve.name.toLowerCase().includes("attenuation")) {
        attenuationStarted = true;
      } else {
        assert.ok(curve.name.toLowerCase().includes("phase"), `Unexpected resistivity curve: ${curve.name}`);
        assert.equal(attenuationStarted, false, `${tool.name} has a Phase curve after Attenuation`);
        phaseCount += 1;
      }
    }
  }
  assert.equal(phaseCount, 53);

  const density = catalog.categories.find((category) => category.name === "DENSITY");
  assert.ok(density);
  assert.equal(density.tools[0].curves[0].unit, "g/cm³");
});

test("reports invalid JSON and missing required catalog fields", () => {
  assert.throws(() => parseCatalog("{"), /JSON inválido/);
  assert.throws(() => parseCatalog('{"category":[]}'), /DescRun/);
  assert.throws(
    () => parseCatalog('{"DescRun":"run","category":[{"name":"Gamma","tools":[{}]}]}'),
    /ferramenta 1: name/,
  );
  assert.throws(
    () => parseCatalog('{"DescRun":"run","category":[{"name":"Gamma","tools":[{"name":"DGR"}]}]}'),
    /curves deve ser uma lista/,
  );
  assert.throws(
    () => parseCatalog('{"DescRun":"run","category":[{"name":"Gamma","tools":[{"name":"DGR","curves":[{}]}]}]}'),
    /curva 1: name/,
  );
});

test("accepts an empty category list", () => {
  assert.deepEqual(parseCatalog('{"DescRun":"run","category":[]}'), {
    runName: "run",
    categories: [],
  });
});

test("filters categories and tools, while no selected filters show everything", () => {
  const catalog = parseCatalog(source);
  const allGroups = getVisibleToolGroups(catalog);
  assert.equal(allGroups.reduce((total, group) => total + group.tools.length, 0), 19);

  const resistivityIndex = catalog.categories.findIndex((category) => category.name === "RESISTIVITY");
  const adrIndex = catalog.categories[resistivityIndex].tools.findIndex((tool) => tool.name === "ADR");
  const visibleGroups = getVisibleToolGroups(catalog, new Set([`${resistivityIndex}:${adrIndex}`]));

  assert.equal(visibleGroups.length, 1);
  assert.equal(visibleGroups[0].category.name, "RESISTIVITY");
  assert.deepEqual(visibleGroups[0].tools.map(({ tool }) => tool.name), ["ADR"]);
});

test("exports selected curves to an XLS workbook using the PDT column rules", () => {
  const catalog = parseCatalog(source);
  const file = buildPdtXls(catalog, new Set(["0:0:0"]));
  const bytes = new Uint8Array(file);
  const workbook = XLSX.read(bytes, { type: "array", cellNF: true });
  const worksheet = workbook.Sheets.PublicDataTable;
  const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });

  assert.deepEqual([...bytes.slice(0, 8)], [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  assert.deepEqual(workbook.SheetNames, ["PublicDataTable"]);
  assert.equal(worksheet.A2.t, "n");
  assert.equal(worksheet.A2.z, "0");
  assert.equal(worksheet.B2.z, "@");
  assert.equal(worksheet.D2.z, "@");
  assert.deepEqual(["F2", "G2", "H2", "I2"].map((address) => worksheet[address]), [
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
  assert.deepEqual(rows[0], [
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
  ]);
  assert.deepEqual(rows[1], [
    1,
    "Gamma Ray",
    "",
    "0 | Desc Run Time | MWD_DRILLING_RT | DGR | Gamma Ray | | ",
    "0 | Desc Run Depth | MWD_DRILLING_RT | DGR | Gamma Ray | | ",
    "",
    "",
    "",
    "",
    "SGRC",
    "Other",
    "Gamma (API)",
  ]);
  assert.equal(rows[1][3].endsWith(" "), true);
  assert.equal(rows[1][4].endsWith(" "), true);

  const densityIndex = catalog.categories.findIndex((category) => category.name === "DENSITY");
  const densityFile = buildPdtXls(catalog, new Set([`${densityIndex}:0:0`]));
  const densityWorkbook = XLSX.read(densityFile, { type: "array" });
  const densityRows = XLSX.utils.sheet_to_json(densityWorkbook.Sheets.PublicDataTable, { header: 1, defval: "" });
  assert.equal(densityRows[1][11], "DENSITY (g/cm³)");

  const emptyFile = buildPdtXls(catalog, new Set());
  const emptyWorkbook = XLSX.read(emptyFile, { type: "array" });
  assert.equal(XLSX.utils.sheet_to_json(emptyWorkbook.Sheets.PublicDataTable, { header: 1 }).length, 1);
});
