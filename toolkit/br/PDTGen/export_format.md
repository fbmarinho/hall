# Formato de exportação

Ao clicar no botão de exportação as curvas selecionadas serão listadas em uma pasta de trabalho Excel 97-2003 (`.xls`), de acordo com a lei de formação de cada linha. A primeira linha contém os cabeçalhos.

O nome da planilha deve ser `PublicDataTable`. As colunas sem dados (PDT RT Var Map, PDT Time Map2, PDT Depth Map2 e PDT RT Var Map2) devem permanecer como células vazias, sem texto vazio armazenado. Use o formato numérico `0` para PDT Enable e o formato de texto `@` para os demais valores.

## Lei de formação de cada linha

- PDT Enable: 1.
- PDT Curve Name: "<name>".
- PDT Mnemonic: Deixar em branco.
- PDT Time Map: "0 | Desc Run Time | <Descriptor_Time> | <record> | <variable> | | "
- PDT Depth Map: "0 | Desc Run Depth | <Descriptor_Depth> | <record> | <variable> | | "
- PDT RT Var Map: Deixar em branco.
- PDT Time Map2: Deixar em branco.
- PDT Depth Map2: Deixar em branco.
- PDT RT Var Map2: Deixar em branco.
- PDTLongMnemonic: <mnemonic>.
- Group: Sempre "Other"
- PDTRemark: "<Categoria> (<unit>)"

## Exemplo

- PDT Enable PDT Curve Name PDT Mnemonic PDT Time Map PDT Depth Map PDT RT Var Map PDT Time Map2 PDT Depth Map2 PDT RT Var Map2 PDTLongMnemonic Group PDTRemark
- 1 AGR Combined Gamma Ray 0 | Desc Run Time | MWD_DRILLING_RT | AGR RT | AGR-T | | 0 | Desc Run Depth | MWD_DRILLING_RT | AGR RT | AGR-T | | AGRC Other AGR
- 1 AGR Comb Gamma Ray BCorr 0 | Desc Run Time | MWD_DRILLING_RT | AGR RT | AGRC-T | | 0 | Desc Run Depth | MWD_DRILLING_RT | AGR RT | AGRC-T | | AGRCC Other AGR
- 1 DGR Combined Gamma Ray 0 | Desc Run Time | MWD_DRILLING_RT | DGR | Gamma Ray | | 0 | Desc Run Depth | MWD_DRILLING_RT | DGR | Gamma Ray | | SGRC Other DGR
- 1 DGR Comb Gamma Ray Bcorr 0 | Desc Run Time | MWD_DRILLING_RT | DGR | Gamma Ray KclBH | | 0 | Desc Run Depth | MWD_DRILLING_RT | DGR | Gamma Ray KclBH | | SGRCC Other DGR
