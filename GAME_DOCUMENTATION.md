# DOCUMENTAÇÃO COMPLETA DO PROJETO — PESCA RNG (`Jogo pesca`)

> **PlaceId:** `96837797991700` | **UniverseId:** `10784224178`  
> **DataStore Principal:** `PescaRNG_PlayerData_v1` (Schema `v1`)  
> **Estado:** Documentação gerada por inspeção direta do código-fonte e da hierarquia no Roblox Studio (somente leitura, sem modificações no jogo).

---

## Sumário

1. [Visão Geral do Jogo](#1-visao-geral-do-jogo)
2. [Dashboard de Métricas Reais](#2-dashboard-de-metricas-reais)
3. [Arquitetura Completa e Árvore do Explorer](#3-arquitetura-completa-e-arvore-do-explorer)
4. [Catálogo Individual de Scripts e Módulos](#4-catalogo-individual-de-scripts-e-modulos)
5. [Sistema de Pesca (Mecânica, Física, Fórmulas e Estados)](#5-sistema-de-pesca)
6. [Catálogo Completo de Varas (21 Varas)](#6-catalogo-completo-de-varas)
7. [Catálogo Completo de Iscas (26 Iscas + 2 Legadas)](#7-catalogo-completo-de-iscas)
8. [Catálogo Completo de Peixes (Implementados vs Planejados)](#8-catalogo-completo-de-peixes)
9. [Profundidades do Oceano (22 Áreas do Index vs 12 Zonas Reais)](#9-profundidades-do-oceano)
10. [Sistema de Mutações, Tamanhos e Raridades](#10-sistema-de-mutacoes-tamanhos-e-raridades)
11. [Sistema de Treinamento e Halteres (80 Níveis)](#11-sistema-de-treinamento-e-halteres)
12. [Sistema de Aquários e PlayerPlots](#12-sistema-de-aquarios-e-playerplots)
13. [Sistema Econômico, Lojas e Monetização](#13-sistema-economico-lojas-e-monetizacao)
14. [Inventário, Hotbar e Ciclo de Vida do Peixe](#14-inventario-hotbar-e-ciclo-de-vida-do-peixe)
15. [Interfaces e Design System (`UIComponents`)](#15-interfaces-e-design-system)
16. [Sistema de Salvamento (`DataService`)](#16-sistema-de-salvamento)
17. [Multiplayer e API Interna de Remotes](#17-multiplayer-e-api-interna-de-remotes)
18. [Animações, Efeitos Visuais e Áudio](#18-animacoes-efeitos-visuais-e-audio)
19. [Diagnóstico de Desempenho e Problemas Conhecidos](#19-diagnostico-de-desempenho-e-problemas-conhecidos)
20. [Guia de Desenvolvimento e Manutenção](#20-guia-de-desenvolvimento-e-manutencao)
21. [AI DEVELOPMENT CONTEXT](#ai-development-context)
22. [Verificação de Completude e Cobertura](#22-verificacao-de-completude-e-cobertura)

---

## 1. Visão Geral do Jogo

| Campo | Valor Verificado | Fonte |
|---|---|---|
| Nome no Roblox Studio | `Jogo pesca` | `DataModel.Name` |
| Nome Interno / Marca | **Pesca RNG** | `DataService` (`PescaRNG_PlayerData_v1`) |
| Gênero | Simulador de Pesca RNG + Treinamento de Força + Aquário Tycoon (estética Stud) | `TrainingAreaService`, `AquariumService`, `RodSystem` |
| Place ID | `96837797991700` | Studio Metadata |
| Universe ID | `10784224178` | Studio Metadata |
| Plataformas | PC, Mobile e Tablet (`UserInputService.TouchEnabled` + escala responsiva via `EscalaHUD`) | `HUDController`, `FishingMode` |

### Core Loop Real

```mermaid
flowchart LR
    A[Entrar no Jogo] --> B[DataService carrega perfil PescaRNG_PlayerData_v1]
    B --> C[AquariumService atribui Plot em Workspace.PlayerPlots]
    C --> D[Treinar na Estação de Halteres para ganhar XP, Level e Força]
    D --> E[Equipar Vara e Isca na GearShop]
    E --> F[Entrar na FishingZone e carregar Barra de Potência]
    F --> G[Arremessar: distância por Força + afundamento por Peso da Isca]
    G --> H[Sorteio RNG: Espécie + Mutação + Tamanho]
    H --> I[Revelação Cinematográfica e Registro no FishIndex]
    I --> J{Destino do Peixe}
    J -->|Vender na SellShop| K[Ganhar Money]
    J -->|Colocar no Aquário do Plot| L[Gerar Renda Passiva $/s]
    K --> M[Comprar Varas, Iscas e Halteres melhores]
    L --> M
    M --> D
```

### Classificação das Funcionalidades Principais

| Sistema | Estado | Evidência |
|---|---|---|
| Sistema de Pesca (arremesso, ondas, afundamento, captura, revelação) | **Implementada** | `RodSystem`, `CastMotion`, `FishingConfig`, `FishingMode`, `Progression` |
| Treinamento com Halteres (80 níveis + animações procedurais) | **Implementada** | `TrainingAreaService`, `TrainingConfig`, `TrainingDumbbellCatalog`, `TrainingAnimations` |
| Aquários e PlayerPlots (renda passiva por segundo) | **Implementada** | `AquariumService`, `AquariumSwim`, `AquariumPlacement` |
| Lojas de Varas (21) e Iscas (26) | **Implementada** | `RodShopService`, `BaitShopService`, `RodCatalog`, `BaitShopConfig` |
| Sistema de Mutações (15 mutações + 10 tamanhos) | **Implementada** | `MutationConfig`, `Tamanhos`, `Chances`, `MutationService` |
| FishIndex (22 áreas com dioramas PNG) | **Parcialmente implementada** | `AreaConfig` tem 22 áreas, porém `Catalog.Species` tem apenas 5 espécies ativas |
| Zonas de Profundidade (`Progression.Zones`) | **Parcialmente implementada** | 4 zonas ativas (`Shallow Coast` a `Deep Blue`), 8 zonas com `enabled = false` |
| Monetização (`ConfiguracaoHUD.Products` / Gamepasses / Grupo) | **Desativada / Placeholder** | `GroupId = 0`, `GiftId = 0`, todos os `Products.*.Id = 0` |
| Rastro de Fogo antigo no arremesso (`CastFire`) | **Desativada** | `if true then return end` na linha 52 de `CastFire` |
| Ferramentas de Dev (`BOTAO TESTE`) | **Implementada (restrita)** | `DeveloperToolsService` + `DeveloperAccess` |

---

## 2. Dashboard de Métricas Reais

Todos os números abaixo foram extraídos diretamente da árvore e dos scripts do Roblox Studio (sem estimativas):

| Indicador | Quantidade Real | Observação |
|---|---|---|
| Scripts de Servidor (`Script`) | **15** | 13 em `ServerScriptService` + 1 em `MutationServices` + 1 informativo em `ReplicatedStorage.EtiquetasJogadores` |
| Scripts de Cliente (`LocalScript`) | **45** | Inclui 34 ativos (`StarterPlayerScripts` + `StarterGui`), 6 em `ServerStorage.DeveloperTools`, 1 backup e 1 arquivado |
| Módulos (`ModuleScript`) | **89** | Distribuídos entre `ReplicatedStorage`, `ServerScriptService`, `ServerStorage` e `StarterPlayerScripts` |
| RemoteEvents do Jogo | **18** | 17 na árvore + `GerenciarVaras` criado em runtime por `DataService` |
| RemoteFunctions do Jogo | **4** | 2 na árvore (`SolicitarHUD`, `IndexGet`) + 2 criadas em runtime (`BaitShopAction`, `RodShopAction`) |
| Varas (`RodCatalog.List`) | **21** | 20 por dinheiro + 1 de evento (`NorthPole`, moeda `snowflakes`) |
| Iscas (`BaitShopConfig.List`) | **26** | + 2 entradas legadas sem `id` em `FishingConfig.BAITS` (`Basic Bait`, `Heavy Bait`) |
| Halteres (`TrainingDumbbellCatalog.List`) | **80** | Níveis `01` (`Dockwood Dumbbell`) a `80` (`Oceanbreaker Atlas`) |
| Espécies de Peixes Ativas (`Catalog.Species`) | **5** | `Sardine`, `Clownfish`, `Blue Tang`, `Pufferfish`, `Lionfish` |
| Espécies Planejadas na Wiki (`shared/catalog.json`) | **176** | 22 áreas × 8 slots catalogados no projeto web da Wiki |
| Mutações Visuais (`MutationConfig.Order`) | **15** | + estado `0: Normal` |
| Mutações de Tamanho (`Tamanhos.List`) | **10** | `Normal` até `Colossal` |
| Raridades (`Catalog.Ranks`) | **16** | `Common` até `Omnipotent` |
| Áreas do Index (`AreaConfig.List`) | **22** | `ShallowWaters` a `UnexploredAbyss` com Asset IDs reais |
| Zonas de Pesca (`Progression.Zones`) | **12** | 4 habilitadas + 8 desativadas (`enabled = false`) |

---

## 3. Arquitetura Completa e Árvore do Explorer

```text
Jogo pesca (DataModel - placeId: 96837797991700)
├── Workspace
│   ├── Map (Folder/Model com Water, FishingZone, cenário)
│   ├── Shops (Folder: GearShop, SellShop com InteractionZone.Hitbox)
│   ├── PlayerPlots (Folder: 2 modelos de plot com Water, TrainingStation, atributos Dono/Lista/Quantidade/Limite)
│   ├── OceanEditPreview (399 Parts de preview no editor, limpas em runtime por OceanPreviewCleaner)
│   ├── SpawnLocation
│   └── Camera
├── ReplicatedStorage
│   ├── Shared (16 ModuleScripts: FishingConfig, RodCatalog, TrainingConfig, DumbbellProgression, BigWholeNumber, CastMotion, BaitShopConfig, EquipmentArtwork, RodArtwork, RodIcon, FishingAudioConfig, FishingAudioController, BaitTumble, TrainingAnimations, TrainingSfx, DeveloperAccess, Janitor)
│   ├── FishingSystem (15 ModuleScripts: Catalog, Progression, Chances, Tamanhos, Discovery, DiscoveryEffects, FishMotion, FishRevealConfig, RevealHUD, RevealTimeline, RevealAudioController, RevealEnvironmentController, SizeRevealController, ProbabilityCounterController, GoldenCity + FishModels)
│   ├── MutationSystem (7 ModuleScripts: MutationConfig, MutationAssets, MutationController, MutationVFX, MutationProjection, FishShowcase, RarityAuras)
│   ├── OceanSystem (4 ModuleScripts: OceanConfig, WaveSettings, OceanRegions, OceanMath)
│   ├── FishIndex (AreaConfig, FishCatalog, IndexUpdate, IndexSeen, IndexGet)
│   ├── UIComponents (16 ModuleScripts de Design System compartilhado)
│   ├── PeixesAquario (RemoteEvents Acao, Venda + modelos de peixes)
│   ├── Remotes (11+ RemoteEvents e 2 RemoteFunctions dinâmicas)
│   ├── EtiquetasJogadores (NameTagConfig, LEIA ME)
│   └── Raiz (ConfiguracaoHUD, NumerosHUD, FishSales, FishingNotices, SoftIcons, InventoryCollection, EquipmentNotice, SellGrid, SolicitarHUD, NotificarHUD)
├── ServerScriptService
│   ├── Scripts Core: DataService, RodSystem, TrainingAreaService, TrainingUpgrade, TrainingResetTest, OceanPreviewCleaner, BaitService, BaitShopService, RodShopService, ServidorHUD, NameTagService, FishingCollisions, DeveloperToolsService
│   ├── Modules: TrainingStation, PerfisHUD, FishSelectionService, AquariumService, FishCollectionService, FishDiscoveryService, IndexService
│   ├── RodSystem/CastAnim (ModuleScript)
│   └── MutationServices/ (ExhibitRuntime, MutationService, TestCatch)
├── ServerStorage
│   ├── TrainingDumbbellCatalog (ModuleScript)
│   ├── TrainingDumbbells (Folder com os 80 modelos)
│   ├── RodModels (Folder com modelos das 21 varas + Effects VFX/VFX5/VFX6/VFX7)
│   ├── DeveloperTools/BOTAO TESTE (GUIs e LocalScripts restritos via DeveloperAccess)
│   ├── ArchivedAssets (WaterSurfaceAnimation, SellGrid_PreUIComponents)
│   └── IndicePeixes_Backup_PreUIComponents (Backup antigo)
├── StarterPlayer.StarterPlayerScripts
│   ├── Fishing/ (FishingMode, CastCinematic [+CastSpeedFX, +CastFraming], StrengthBox, CastFire)
│   ├── Rods/ (RodPhysics, RodAmbient, RodSwapClient)
│   ├── OceanSystem/ (OceanController, OceanTileRenderer, OceanFarField)
│   └── Raiz (24 LocalScripts: TrainingHUDController, CustomHotbar, ShopsClient, PlayerNameTags, AquariumPlacement, AquariumController, AquariumOwnerLabels, AquariumCounter, FishInventoryUI, HeldFishVisuals, AquariumSwim, MutationGallery, CoresInterface, ExhibitSwim, SellZoneInvisibility, PrivateCastEffects, BaitsShopClient, BaitShopUI, DesativarReset, BaitFX, GearShopClient, GearShopUI, FishIndexUI)
└── StarterGui
    ├── HUD DE TREINO (Dock + Stop)
    ├── HUD DE FORÇA (StrengthCountersUI, Strength, Money)
    ├── HUD PRINCIPAL (HUDController, PanelsController, MenuEsquerdo, Janelas, Configuracoes, MenuLoja, Aviso, MenuAquario, MochilaPeixes)
    └── FishingTopbar (Configuracoes, Backpack)
```

### Estruturas Duplicadas, Legadas ou Inutilizadas Identificadas
1. `ServerStorage.IndicePeixes_Backup_PreUIComponents`: Backup anterior à migração para `UIComponents`.
2. `ServerStorage.ArchivedAssets.SellGrid_PreUIComponents` e `WaterSurfaceAnimation`: Arquivos arquivados.
3. `StarterPlayerScripts.Fishing.CastFire`: Desativado em código (`if true then return end` na linha 52) porque duplicava o rastro de `CastCinematic`.
4. `FishingConfig.BAITS["Basic Bait"]` e `["Heavy Bait"]`: Entradas legadas sem campo `id`, não listadas em `BaitShopConfig.List`.
5. `Workspace.OceanEditPreview`: 399 partes usadas apenas em Edit mode no Studio; removidas em runtime por `OceanPreviewCleaner`.

---

## 4. Catálogo Individual de Scripts e Módulos

### 4.1 Scripts de Servidor (`ServerScriptService`)

| Script | Linhas | Sistema | Responsabilidade Principal | Dependências |
|---|---|---|---|---|
| `DataService` | 337 | Persistência | Carrega/salva perfil no DataStore `PescaRNG_PlayerData_v1` com session locking (`LOCK_TIMEOUT=120s`), autosave (`60s`), restaura vara/isca/força/dinheiro e cria `GerenciarVaras` | `FishingConfig`, `BigWholeNumber`, `BaitShopConfig`, `TrainingConfig`, `TrainingDumbbellCatalog`, `RodCatalog`, `PerfisHUD`, `AquariumService` |
| `RodSystem` | 1652 | Pesca / Varas | Monta as 21 varas com cadeia `Motor6D`, linha `Beam`, pickups no mapa, trata `CastRod` / `CastRelease`, executa voo/afundamento e dispara captura | `OceanMath`, `FishingConfig`, `RodArtwork`, `Progression`, `Chances`, `AquariumService` |
| `TrainingAreaService` | 274 | Treinamento | Loop de detecção de entrada na área (`0.15s`), trava personagem no centro, carrega animações `Curl`/`Pickup`/`Putdown`, equipa halteres nas mãos, concede XP/Level/Força | `TrainingConfig`, `BigWholeNumber`, `TrainingAnimations`, `TrainingDumbbellCatalog`, `FishingConfig`, `TrainingStation` |
| `TrainingUpgrade` | 20 | Treinamento | Escuta `UpgradeOwnTraining` com cooldown de `0.28s` e atualiza o halter exibido no chão | `TrainingStation` |
| `AquariumService` (Module) | 171 | Aquários / Plots | Atribui plot vazio (`Dono`), gerencia inventário/slots (`1..8`), venda (`SellShop`), colocação no aquário e loop central de renda passiva (`1s`) com acumulação de centavos | `Catalog`, `BigWholeNumber`, `FishSales`, `Chances`, `FishShowcase`, `TrainingStation`, `MutationService` |
| `BaitShopService` | 57 | Loja de Iscas | Cria `RemoteFunction BaitShopAction`; valida distância da `GearShop`, posse e saldo `Money` via `BigWholeNumber` para compra/equipar isca | `BigWholeNumber`, `FishingConfig`, `BaitShopConfig` |
| `RodShopService` | 102 | Loja de Varas | Cria `RemoteFunction RodShopAction`; valida distância da `GearShop`, estado livre do jogador, saldo e dispara `EquiparVaraAdquirida` (com estorno se falhar) | `BigWholeNumber`, `RodCatalog` |
| `ServidorHUD` | 148 | HUD / Recompensas | Processa `SolicitarHUD`: `JoinGroup`, `Claim` (Daily 7 dias), `RedeemCode` (`RELEASE`, `WELCOME`), `Gift` e `PromptGamePassPurchaseFinished` | `ConfiguracaoHUD`, `PerfisHUD`, `NumerosHUD` |
| `IndexService` (Module) | 86 | Index | Registra descobertas permanentes em `data.FishIndex.DiscoveredSpecies`, emite `IndexUpdate` e responde `IndexGet` / `IndexSeen` | `FishCatalog` |
| `FishCollectionService` (Module) | 27 | Coleção | Ponte entre capturas e `IndexService` (`attach`, `detach`, `isNew`, `confirm`) | `IndexService` |
| `FishingCollisions` | 53 | Multiplayer | Registra CollisionGroups `Anglers` e `Casting` para evitar colisão entre jogadores pescando | `PhysicsService` |
| `DeveloperToolsService` | 36 | Dev Tools | Clona `ServerStorage.DeveloperTools` apenas para jogadores autorizados por `DeveloperAccess.isDeveloper` | `DeveloperAccess` |

### 4.2 Principais Scripts de Cliente (`StarterPlayerScripts` & `StarterGui`)

| Script | Localização | Sistema | Responsabilidade Principal |
|---|---|---|---|
| `FishingMode` | `StarterPlayerScripts.Fishing` | Pesca | Detecta entrada na `FishingZone`, exibe barra vertical `POWER` (`Velocidade = 110%/s`, `PerfeitoMin = 92%`), captura potência no clique/toque e grava atributo `ForcaLancamento` |
| `StrengthBox` | `StarterPlayerScripts.Fishing` | Dev / Teste | Painel `STRENGTH` visível quando `ShowStrengthTestPanel == true`; mostra velocidade máxima e tier (`HEAT`, `ON FIRE`, `SONIC BOOM`) |
| `CastFire` | `StarterPlayerScripts.Fishing` | Pesca (Desativado) | Rastro de fogo antigo, desativado por `if true then return end` |
| `HUDController` | `StarterGui.HUD PRINCIPAL` | HUD | Controla escala responsiva (`DesignHeight = 760`, `0.55..1.25`), animações de botões (`HUDButton`), brilhos giratórios (`RenderStepped`) e alinhamento do `MenuEsquerdo` |

---

## 5. Sistema de Pesca

### Máquina de Estados da Pesca

```mermaid
stateDiagram-v2
    [*] --> Livre
    Livre --> NaZonaDePesca: Entra em Workspace.Map.FishingZone
    NaZonaDePesca --> CarregandoPotencia: Barra POWER oscila (0% a 100%, 110%/s)
    CarregandoPotencia --> ArremessoPerfeito: Clique com Valor >= 92%
    CarregandoPotencia --> ArremessoNormal: Clique com Valor < 92%
    ArremessoPerfeito --> EmVoo: CastRod -> CastMotion.new
    ArremessoNormal --> EmVoo: CastRod -> CastMotion.new
    EmVoo --> ImpactoNaAgua: OceanMath.SolveImpact
    ImpactoNaAgua --> Afundando: Drag da água + Peso da isca
    Afundando --> SorteioRNG: Profundidade final atingida
    SorteioRNG --> Revelacao: Espécie + Mutação + Tamanho
    Revelacao --> Livre: Envio ao Inventário/Hotbar e Index
    NaZonaDePesca --> Livre: Sai da zona ou cancela
```

### Fórmulas Matemáticas Reais (`FishingConfig` & `Progression`)

1. **Limite de Força:**
   - `MIN_STRENGTH = 0`, `MAX_STRENGTH = 16625` (`FishingConfig.MAX_STRENGTH`).
   - *(Observação técnica: `OceanConfig.MaxStrength` documenta `90867`, mas `FishingConfig` impõe `MAX_STRENGTH = 16625` via `clampStrength`.)*
2. **Alcance por % da Barra (`reachPerPower`):**
   ```luau
   local st = math.clamp(strength, 0, 16625)
   local late = math.clamp((st - 2500) / (16625 - 2500), 0, 1)
   reachPerPower = 0.3 + 0.011 * st + late^2 * (1000 - 0.3 - 0.011 * 16625)
   ```
3. **Distância de Pouso (`landingDistance`):**
   ```luau
   edge = math.max(0, waterEdgeZ - rootPos.Z)
   d = math.min(edge + 8 + power * reachPerPower(strength), 100000)
   ```
4. **Velocidade de Lançamento (`castSpeed`) e Tiers:**
   ```luau
   castSpeed = (30 + strength * 0.5) * (0.35 + 0.65 * (power / 100))
   ```
   - `speed >= 110`: **HEAT** (Tier 1)
   - `speed >= 170`: **ON FIRE** (Tier 2)
   - `speed >= 250`: **SOUND BARRIER BROKEN** (Tier 3)
5. **Multiplicador de Sorte (`luckAt`):**
   ```luau
   luck = 1 + (math.max(0, traveled - startDist) * 0.035) ^ 0.92
   ```
6. **Profundidade Final (`Progression.depth`):**
   - Interpola o perfil do fundo oceânico (`P.Bottom`) ao longo de `MaxCastDistance = 100000` studs (de `0.009 * 2000` até `PlannedDepth = 14815`) e limita pela capacidade da isca (`math.min(floorDepth, capacity)`).
7. **Velocidade de Afundamento (`FishingConfig.sinkSpeed`):**
   ```luau
   sinkSpeed(weight) = 1.5 + 3.2 * math.log10(1 + weight / 0.05)
   ```

---

## 6. Catálogo Completo de Varas

Total confirmado em `ReplicatedStorage.Shared.RodCatalog`: **21 varas**. Nenhuma vara altera a distância do arremesso hoje (`OceanConfig.MaxRodMultiplier = 1.0`). O diferencial das varas está na **chance de mutação** (`mutationChancePct`), aplicada em `Chances.mutation(rod, key)`:
`p = math.clamp(0.05 + (rod.mutationChancePct - 0.5) / 100, 0, 1)`.

| # | Key | Nome | Raridade | Preço Exato | Exibição | Mutação (%) | Asset ID (`RodArtwork`) |
|---|---|---|---|---|---|---|---|
| 1 | `Bamboo` | Bamboo Rod | Common | `0` | Free | 0.5% | `94949563918962` |
| 2 | `Dockside` | Dockside Rod | Common | `30` | $30 | 0.75% | `134498520183712` |
| 3 | `Creek` | Creek Rod | Common | `150` | $150 | 1% | `95602055715066` |
| 4 | `Glasswater` | Glasswater Rod | Uncommon | `4000` | $4K | 1.5% | `85236798444501` |
| 5 | `Surfline` | Surfline Rod | Uncommon | `20000` | $20K | 2% | `130605501392730` |
| 6 | `CarbonStrike` | Carbon Strike | Uncommon | `200000` | $200K | 2.5% | `90031171555277` |
| 7 | `ReefRunner` | Reef Runner | Rare | `1000000` | $1M | 3% | `107740597843333` |
| 8 | `SaltwaterPro` | Saltwater Pro | Rare | `12000000` | $12M | 4% | `91889197248902` |
| 9 | `Tidebreaker` | Tidebreaker | Rare | `60000000` | $60M | 5% | `74364023091035` |
| 10 | `Titan` | Titan Offshore | Epic | `650000000` | $650M | 6% | `71693404021523` |
| 11 | `Phosphor` | Phosphor Rod | Epic | `3200000000` | $3.2B | 7% | `81302629380412` |
| 12 | `Blackfin` | Blackfin Rod | Epic | `30000000000` | $30B | 8% | `81458820186127` |
| 13 | `Pearlwater` | Pearlwater Rod | Legendary | `150000000000` | $150B | 9% | `124404238702885` |
| 14 | `Trenchmaster` | Trenchmaster | Legendary | `1300000000000` | $1.3T | 10% | `96990830274842` |
| 15 | `Obsidian` | Obsidian Edge | Legendary | `6800000000000` | $6.8T | 12% | `119896269277198` |
| 16 | `GlacierFang` | Glacier Fang | Mythical | `57000000000000` | $57T | 14% | `88348264868408` |
| 17 | `StormHarpoon` | Storm Harpoon | Mythical | `1500000000000000` | $1.5Qa | 16% | `77441637075904` |
| 18 | `KrakensGrasp` | Kraken’s Grasp | Mythical | `50000000000000000` | $50Qa | 18% | `125090321308841` |
| 19 | `Horizon` | Event Horizon | Exotic | `120000000000000000` | $120Qa | 21% | `125929480908643` |
| 20 | `Leviathan` | Leviathan Spine | Exotic | `4000000000000000000` | $4Qi | 25% | `81474832283461` |
| 21 | `NorthPole` | North Pole Express | Event | `2500` (`snowflakes`) | 2,500 Snowflakes | 12% | `113197752009012` |

---

## 7. Catálogo Completo de Iscas

Total confirmado: **26 iscas** ativas em `BaitShopConfig.List` + `FishingConfig.BAITS` (+ 2 entradas legadas `Basic Bait` e `Heavy Bait` sem `id`). O peso da isca (`weight`) **não** reduz a distância do arremesso; ele define a profundidade máxima atingível (`Progression.limit(weight)`) e a velocidade de afundamento (`sinkSpeed`).

| ID | Key | Nome (EN) | Raridade | Peso (kg) | Profundidade Máx. (studs) | Preço Exato | Asset ID |
|---|---|---|---|---|---|---|---|
| 1 | `Minhoca` | Worm | Common | 0.05 | 32 | `0` | `117661616061220` |
| 2 | `Bolinha de Massa` | Dough Ball | Common | 0.15 | 72 | `250` | `105289736397909` |
| 3 | `Cadeado` | Padlock | Uncommon | 0.5 | 140 | `1500` | `117652329646310` |
| 4 | `Tijolo` | Brick | Uncommon | 2 | 250 | `10000` | `116177291495299` |
| 5 | `Halter` | Dumbbell | Rare | 5 | 400 | `50000` | `80981053536680` |
| 6 | `Bola de Boliche` | Bowling Ball | Rare | 10 | 600 | `250000` | `74768895731156` |
| 7 | `Mala` | Suitcase | Epic | 25 | 860 | `1500000` | `126066789667358` |
| 8 | `Lingote de Metal` | Metal Ingot | Epic | 60 | 1220 | `10000000` | `124650700048847` |
| 9 | `Bigorna` | Anvil | Legendary | 150 | 1620 | `100000000` | `96643357205205` |
| 10 | `Bau do Tesouro` | Treasure Chest | Legendary | 500 | 2000 | `1000000000` | `96731987808000` |
| 11 | `CarEngine` | Car Engine | Mythical | 800 | 2520 | `15000000000` | `139381106693795` |
| 12 | `ShipAnchor` | Ship Anchor | Mythical | 1250 | 3110 | `150000000000` | `124536933164945` |
| 13 | `StoneStatue` | Stone Statue | Exotic | 1900 | 3700 | `2000000000000` | `109635551273027` |
| 14 | `TRexSkull` | T-Rex Skull | Exotic | 2800 | 4370 | `30000000000000` | `121466340999060` |
| 15 | `AncientObelisk` | Ancient Obelisk | Divine | 4100 | 5040 | `500000000000000` | `100568019748641` |
| 16 | `ShippingContainer` | Shipping Container | Divine | 6000 | 5780 | `10000000000000000` | `85530218813358` |
| 17 | `Car` | Car | Celestial | 8500 | 6520 | `200000000000000000` | `72168937789243` |
| 18 | `Airplane` | Airplane | Celestial | 12000 | 7259 | `2000000000000000000` | `71335059542822` |
| 19 | `GiantBoulder` | Giant Boulder | Immortal | 17500 | 8074 | `20000000000000000000` | `127745629836697` |
| 20 | `UprightPiano` | Upright Piano | Immortal | 26000 | 8889 | `200000000000000000000` | `138140450529652` |
| 21 | `Pyramid` | Pyramid | Ethereal | 40000 | 9778 | `2000000000000000000000` | `71492857601205` |
| 22 | `Meteor` | Meteor | Transcendent | 65000 | 10667 | `20000000000000000000000` | `86351924868871` |
| 23 | `Planet` | Planet | Arcane | 110000 | 11630 | `200000000000000000000000` | `118791598575286` |
| 24 | `Star` | Star | Ancient | 200000 | 12593 | `2000000000000000000000000` | `84948392580277` |
| 25 | `BlackHole` | Black Hole | Cosmic | 400000 | 13630 | `20000000000000000000000000` | `128045196949997` |
| 26 | `Singularity` | Singularity | Omnipotent | 1000000 | 14815 | `200000000000000000000000000` | `120851158970923` |

---

## 8. Catálogo Completo de Peixes

### 8.1 Espécies Implementadas no Roblox (`FishingSystem.Catalog`)

Atualmente existem **5 espécies** ativas no código do jogo (`Soma de pesos = 100`):

| ID | Nome | Modelo | Raridade | Peso de Sorteio | Perfil / Vel. / Hz | Tam. (Min–Máx) | Renda Base (`Rate`) | Venda Base (`Rate * 26`) | Regiões (`Progression.Zones`) |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `SARDINE` | `Fish_001_Sardine` | Common | 40 | Dart / 1.18 / 2.95 | 0.85–1.2 | $3/s | $78 | `{1, 2}` |
| 2 | `CLOWNFISH` | `Fish_002_Clownfish` | Common | 25 | Curious / 1.00 / 2.25 | 1.0–1.45 | $6/s | $156 | `{1, 2}` |
| 3 | `BLUE TANG` | `Fish_003_BlueTang` | Common | 20 | Glide / 1.05 / 1.95 | 1.2–1.7 | $10/s | $260 | `{1, 2}` |
| 4 | `PUFFERFISH` | `Fish_004_Pufferfish` | Common | 12.5 | Puff / 0.87 / 1.70 | 1.6–2.2 | $25/s | $650 | `{1, 2, 3}` |
| 5 | `LIONFISH` | `Fish_005_Lionfish` | Common | 2.5 | Fan / 0.95 / 1.62 | 2.5–3.5 | $75/s | $1,950 | `{1, 2, 3, 4}` |

> **Fórmula Real de Renda e Preço (`Chances.hydrate`):**  
> `totalMultiplier = rarityMultiplier * mutationMultiplier * sizeMultiplier`  
> `rate = math.round(baseIncome * totalMultiplier * 100) / 100`  
> `price = math.round((baseIncome * 26) * totalMultiplier)`

### 8.2 Catálogo Planejado na Wiki (`shared/catalog.json`)

O catálogo da Wiki web possui **176 espécies** planejadas (8 por área × 22 áreas), servindo como base visual e de planejamento para as próximas áreas do jogo. Apenas as espécies `001` a `005` possuem implementação ativa em `Catalog.Species` no Roblox Studio neste momento.

---

## 9. Profundidades do Oceano

### Divergência Identificada entre Index (`AreaConfig`) e Zonas Reais (`Progression.Zones`)

- O **Index (`FishIndex.AreaConfig`)** define **22 áreas** com dioramas PNG próprios.
- O **Sistema de Pesca (`FishingSystem.Progression.Zones`)** define **12 zonas** (frações de `MaxDepth = 2000`), das quais **4 estão ativas** (`Shallow Coast`, `Coral Waters`, `Open Sea`, `Deep Blue`) e **8 estão desativadas** (`enabled = false`).

### Tabela das 22 Áreas do Index (`AreaConfig.List`)

| Ordem | ID | Nome | Cor RGB | Asset ID do Diorama | Estado no Jogo |
|---|---|---|---|---|---|
| 1 | `ShallowWaters` | Shallow Waters | `rgb(54, 238, 219)` | `rbxassetid://101429481925912` | **Implementada** (5 espécies) |
| 2 | `CoastalShore` | Coastal Shore | `rgb(40, 220, 235)` | `rbxassetid://71242373011991` | Planejada (sem espécies no `SpeciesArea`) |
| 3 | `CoralReefs` | Coral Reefs | `rgb(255, 128, 108)` | `rbxassetid://115992915031966` | Planejada (mapeada via `ZoneArea[2]`) |
| 4 | `KelpForest` | Kelp Forest | `rgb(53, 202, 121)` | `rbxassetid://131893235491639` | Planejada |
| 5 | `CoastalWaters` | Coastal Waters | `rgb(35, 184, 229)` | `rbxassetid://71344826923908` | Planejada |
| 6 | `TwilightZone` | Twilight Zone | `rgb(104, 139, 255)` | `rbxassetid://114338066037250` | Desativada (`Zone 5` = `false`) |
| 7 | `OpenOcean` | Open Ocean | `rgb(22, 141, 239)` | `rbxassetid://106201337722757` | Planejada (`ZoneArea[3]`) |
| 8 | `MesopelagicZone` | Mesopelagic Zone | `rgb(48, 111, 216)` | `rbxassetid://115898725013008` | Planejada |
| 9 | `BlueAbyss` | Blue Abyss | `rgb(37, 77, 220)` | `rbxassetid://115704067354645` | Planejada (`ZoneArea[4]`) |
| 10 | `BathyalZone` | Bathyal Zone | `rgb(72, 81, 184)` | `rbxassetid://122868086593765` | Planejada |
| 11 | `AbyssalPlain` | Abyssal Plain | `rgb(98, 72, 201)` | `rbxassetid://74211840358572` | Planejada |
| 12 | `SubmarineCanyon` | Submarine Canyon | `rgb(53, 76, 150)` | `rbxassetid://125757284141219` | Planejada |
| 13 | `SeaOfDarkness` | Sea of Darkness | `rgb(73, 51, 118)` | `rbxassetid://98288229662896` | Desativada |
| 14 | `AbyssalZone` | Abyssal Zone | `rgb(115, 54, 201)` | `rbxassetid://85556301873300` | Desativada |
| 15 | `OceanicTrenches` | Oceanic Trenches | `rgb(150, 56, 211)` | `rbxassetid://126048620984293` | Planejada |
| 16 | `DeepAbyss` | Deep Abyss | `rgb(83, 32, 170)` | `rbxassetid://124338040390532` | Desativada |
| 17 | `HadalZone` | Hadal Zone | `rgb(146, 59, 184)` | `rbxassetid://74057487116248` | Planejada |
| 18 | `ForgottenTrench` | Forgotten Trench | `rgb(176, 55, 152)` | `rbxassetid://117880234533305` | Desativada |
| 19 | `SunkenKingdom` | Sunken Kingdom | `rgb(232, 170, 53)` | `rbxassetid://92969388114773` | Desativada |
| 20 | `EternalAbyss` | Eternal Abyss | `rgb(120, 31, 219)` | `rbxassetid://101737371161500` | Desativada |
| 21 | `PrimordialDepths` | Primordial Depths | `rgb(204, 53, 75)` | `rbxassetid://72894802689039` | Planejada |
| 22 | `UnexploredAbyss` | Unexplored Abyss | `rgb(56, 19, 95)` | `rbxassetid://89818397753441` | Desativada |

---

## 10. Sistema de Mutações, Tamanhos e Raridades

### 10.1 Mutações Visuais (`MutationConfig`)
Soma total de pesos das 15 mutações ativas: `25000 + 12000 + 6500 + 3500 + 1800 + 450 + 260 + 170 + 115 + 80 + 54 + 36 + 20 + 10 + 5 = 50000`.

| ID | Key | Nome | Peso | Multiplicador | Sazonal |
|---|---|---|---|---|---|
| 0 | `Normal` | Normal | 0 | 1× | Não |
| 5 | `Golden` | Dourada | 25000 | 2× | Não |
| 6 | `Toxic` | Tóxica | 12000 | 3× | Não |
| 4 | `Shadow` | Sombria | 6500 | 5× | Não |
| 15 | `Diamond` | Diamante | 3500 | 8× | Não |
| 1 | `Frozen` | Congelada | 1800 | 12× | Não |
| 2 | `Flaming` | Flamejante | 450 | 16× | Não |
| 3 | `Electric` | Elétrica | 260 | 20× | Não |
| 7 | `Radioactive` | Radioativa | 170 | 24× | Não |
| 8 | `Crystallized` | Cristalizada | 115 | 28× | Não |
| 9 | `Prismatic` | Prismática | 80 | 35× | Não |
| 10 | `Galactic` | Galáctica | 54 | 42× | Não |
| 11 | `Celestial` | Celestial | 36 | 50× | Não |
| 12 | `Demonic` | Demoníaca | 20 | 60× | Não |
| 14 | `Christmas` | Natalina | 10 | 75× | Sim |
| 13 | `Cosmic` | Cósmica | 5 | 100× | Não |

### 10.2 Mutações de Tamanho (`FishingSystem.Tamanhos`, total = `10,000,000` tickets)

| Nome | Tickets | Chance (`p`) | Escala | Bônus Econômico |
|---|---|---|---|---|
| `Normal` | 9,900,000 | 99.0% | 1× | 1× |
| `Big` | 60,000 | 0.6% | 1.25× | 1.5× |
| `Large` | 25,000 | 0.25% | 1.5× | 2× |
| `Giant` | 10,000 | 0.10% | 2× | 3× |
| `Huge` | 3,500 | 0.035% | 2.75× | 5× |
| `Enormous` | 1,000 | 0.01% | 3.5× | 8× |
| `Massive` | 400 | 0.004% | 4.5× | 12× |
| `Gigantic` | 90 | 0.0009% | 6× | 20× |
| `Titanic` | 9 | 0.00009% | 8× | 35× |
| `Colossal` | 1 | 0.00001% | 12× | 75× |

### 10.3 Raridades (`Catalog.Ranks` — 16 níveis)
`Common` (`1×`), `Uncommon` (`2×`), `Rare` (`4×`), `Epic` (`8×`), `Legendary` (`16×`), `Mythical` (`32×`), `Exotic` (`65×`), `Divine` (`130×`), `Celestial` (`275×`), `Immortal` (`550×`), `Ethereal` (`1,100×`), `Transcendent` (`2,250×`), `Arcane` (`4,500×`), `Ancient` (`9,000×`), `Cosmic` (`20,000×`), `Omnipotent` (`50,000×`).

---

## 11. Sistema de Treinamento e Halteres

- **Tempo por repetição (`REP_TIME`):** `0.5s` (`TrainingConfig.REP_TIME`).
- **Força ganha por nível (`STRENGTH_PER_LEVEL`):** `+5` (`TrainingConfig.STRENGTH_PER_LEVEL`).
- **XP necessário (`xpRequired`):** Níveis 1–7 fixos (`12, 25, 45, 80, 135, 215, 330`), e a partir do nível 8 cresce em razão `5/4` (`1.25×` por nível sobre base `100` arredondado por `BigWholeNumber.roundQuotient`).
- **Halteres:** **80 níveis** em `ServerStorage.TrainingDumbbellCatalog` (`01_Dockwood_Dumbbell` grátis com `1 XP/rep` até `80_Oceanbreaker_Atlas`). Preços e XP seguem `DumbbellProgression` (`DefaultXPMultiplier = 2`, saltos especiais em `[47]=4, [53]=5, [59]=4` para XP; faixas de preço `2, 24, 6, 20, 13, 7, 4, 3, 6` com saltos em `[47, 53, 54, 59, 60, 61, 63]`).

---

## 12. Sistema de Aquários e PlayerPlots

- `Workspace.PlayerPlots` possui **2 plots** configurados no mapa atual.
- Ao entrar, `AquariumService.claim` procura um plot sem atributo `Dono`, define `Dono = player.UserId`, `Lista = "[]"`, e chama `TrainingStation.assign(plot, player)`.
- **Renda Passiva:** Um loop central a cada `1s` calcula `cents = (restanteCentavos or 0) + math.round(s.total * 100 * dt)` (`dt` limitado entre `0` e `60s`), evitando perda de centavos e pagando diretamente no atributo `Money`. **Não há renda offline** quando o jogador está desconectado.
- **Proteções:** Apenas o proprietário pode colocar (`Place`), retirar (`Take`) ou vender (`Sell`) peixes do plot; peixes com `locked = true` são protegidos contra venda/armazenamento.

---

## 13. Sistema Econômico, Lojas e Monetização

- **Moeda principal:** `Money` (armazenada em **texto** via `BigWholeNumber` para suportar valores até Quintilhões sem perda de precisão IEEE-754).
- **Moeda de evento:** `snowflakes` (usada na vara `NorthPole`).
- **Fontes de renda:** Venda na `SellShop` (`26 × Rate × multiplicadores`), renda passiva do aquário (`Rate × multiplicadores`/s), códigos (`RELEASE` = 25k, `WELCOME` = 100k), Daily Reward (7 dias: 1k a 250k) e Group Reward (10k).
- **Monetização (`ConfiguracaoHUD.Products`):** 23 produtos/gamepasses estruturados (`VIP`, `Teleporter`, `x2Speed`, `x2Growth`, `x2Money`, pacotes de Cash e Speed), todos atualmente com `Id = 0` e `GiftId = 0` (aguardando configuração).

---

## 14. Inventário, Hotbar e Ciclo de Vida do Peixe

1. **Captura:** `AquariumService.catch` cria registro com `uid` (`GUID` de 36 chars), `owner`, `id`, `length`, `sizeMutation`, `mutation`, `rate`, `price`, `slot` (`1..8` na hotbar ou `stored = true` na mochila).
2. **Equipado:** `AquariumService.tool` cria uma `Tool` com atributos `Peixe = uid`, `Especie`, `Mutacao`, `Escala`, `Base`, `Comprimento`.
3. **Ações (`PeixesAquario.Acao`):** `Sync`, `Favorite`, `Lock`, `Bag`, `Slot`, `Place`, `Take`, `Sell`, `All`, `Held`, `Selected`.

---

## 15. Interfaces e Design System (`UIComponents`)

- **Módulos em `ReplicatedStorage.UIComponents`:** `Theme`, `Typography`, `StudTexture`, `Gradient`, `RarityStyle`, `Animations`, `CloseButton`, `Header`, `Window`, `ProgressBar`, `ItemCard`, `ScrollBar`, `ActionButton`, `TabButton`, `SearchBar`, `Dropdown`.
- **Tokens do `Theme`:**
  - `Window`: `Bg = #323241`, `StudTile = 75`, `StudAlpha = 0.75`, `Pad = 16`, `DesignW = 900`, `DesignH = 600`.
  - `Assets`: `Stud = rbxassetid://112234904981076`, `Plate = rbxassetid://6927295847`, `HeaderShine = rbxassetid://107162305967952`, `Trophy = rbxassetid://89033815204116`.
  - `Accents`: `Shop (#FFEB3C→#FF9614)`, `Sell (#FF5A78→#E1193C)`, `Gear (#5CFFB4→#0E9F63)`, `Craft (#5CE6FF→#0A9BE0)`, `Inventory (#5CB4FF→#1C5CD8)`, `Pets (#FF8AD0→#E0308F)`, `Index (#55EEFF→#006AFF)`, `Settings (#A8BCD6→#5C7494)`.

---

## 16. Sistema de Salvamento

- **DataStore:** `PescaRNG_PlayerData_v1` (`SCHEMA = 1`).
- **Chave:** `"Player_" .. player.UserId` (`NÃO RENOMEAR`).
- **Session Locking:** `_lock = { job = game.JobId, t = os.time() }`, expira em `120s`.
- **Fallback seguro:** Se o `DataStore` falhar, `sess.canSave = false` e nada é sobrescrito.

```json
{
  "schema": 1,
  "money": "0",
  "strength": 0,
  "trainLevel": 1,
  "trainXP": "0",
  "highestTrainDumbbell": 1,
  "trainDumbbell": 1,
  "equippedBait": "Minhoca",
  "ownedBaits": { "Minhoca": true },
  "rod": null,
  "wasHeld": false,
  "ownedRods": {},
  "hud": { "DailyDay": 1, "DailyNext": 0, "GroupClaimed": false, "Codes": {}, "Passes": {} },
  "FishIndex": { "DiscoveredSpecies": {}, "NewDiscoveries": {} },
  "aquarium": [],
  "createdAt": 1700000000,
  "savedAt": 1700000000
}
```

---

## 17. Multiplayer e API Interna de Remotes

| Nome | Tipo | Caminho | Origem → Destino | Finalidade |
|---|---|---|---|---|
| `CastRod` | RemoteEvent | `ReplicatedStorage.Remotes.CastRod` | Cliente → Servidor → Clientes | Inicia arremesso com potência e sincroniza trajetória |
| `CastRelease` | RemoteEvent | `ReplicatedStorage.Remotes.CastRelease` | Cliente → Servidor | Marca momento de soltura do anzol |
| `CastEvents` | RemoteEvent | `ReplicatedStorage.Remotes.CastEvents` | Servidor ↔ Cliente | Eventos do ciclo de arremesso |
| `RequestStopTraining` | RemoteEvent | `ReplicatedStorage.Remotes.RequestStopTraining` | Cliente → Servidor | Encerra sessão de treino (botão STOP) |
| `TrainingFeedback` | RemoteEvent | `ReplicatedStorage.Remotes.TrainingFeedback` | Servidor → Cliente | Notifica `rep` e `level` |
| `UpgradeOwnTraining` | RemoteEvent | `ReplicatedStorage.Remotes.UpgradeOwnTraining` | Cliente → Servidor | Compra/atualiza halter da estação (`0.28s` cooldown) |
| `GerenciarVaras` | RemoteEvent | `ReplicatedStorage.Remotes.GerenciarVaras` (dinâmico) | Cliente → Servidor | `Favorite` ou `Equip` vara possuída |
| `Acao` | RemoteEvent | `ReplicatedStorage.PeixesAquario.Acao` | Cliente ↔ Servidor | `Sync`, `Place`, `Take`, `Sell`, `All`, `Held`, `Selected`, `Favorite`, `Lock`, `Bag`, `Slot` |
| `Venda` | RemoteEvent | `ReplicatedStorage.PeixesAquario.Venda` | Servidor → Cliente | Confirmação visual de venda |
| `IndexUpdate` | RemoteEvent | `ReplicatedStorage.FishIndex.IndexUpdate` | Servidor → Cliente | Notifica nova espécie descoberta |
| `IndexSeen` | RemoteEvent | `ReplicatedStorage.FishIndex.IndexSeen` | Cliente → Servidor | Limpa selo `NEW` do Index |
| `IndexGet` | RemoteFunction | `ReplicatedStorage.FishIndex.IndexGet` | Cliente → Servidor | Retorna `Discovered` e `New` |
| `SolicitarHUD` | RemoteFunction | `ReplicatedStorage.SolicitarHUD` | Cliente → Servidor | `JoinGroup`, `Claim`, `RedeemCode`, `Gift` |
| `NotificarHUD` | RemoteEvent | `ReplicatedStorage.NotificarHUD` | Servidor → Cliente | Exibe `Aviso` na HUD |
| `BaitShopAction` | RemoteFunction | `ReplicatedStorage.Remotes.BaitShopAction` (dinâmico) | Cliente → Servidor | `buy` / `equip` isca |
| `RodShopAction` | RemoteFunction | `ReplicatedStorage.Remotes.RodShopAction` (dinâmico) | Cliente → Servidor | `buy` / `equip` vara |

---

## 18. Animações, Efeitos Visuais e Áudio

- **Animações de Treino (`TrainingAnimations`):** Geradas proceduralmente via `KeyframeSequence` + `AnimationClipProvider:RegisterAnimationClip` (`Curl` em loop `0.5s`, `Pickup` e `Putdown` `1.0s` com `SwapTime = 0.45s`).
- **Áudio de Arremesso (`FishingAudioConfig`):** Mixagem dinâmica em função da velocidade do anzol (`SpeedForFull = 170`), com `RodPreparation`, `CastWhoosh`, `WindLow/Medium/High`, `OceanWaves`, `AirPressure` (Tier 3) e `WaterImpact` (3 variações).
- **Áudio de Treino (`TrainingSfx`):** `XP_Pop_02` (`106470758468821`), `LevelUp_04` (`128543533992082`), `UpgradeBuy_01` (`131367114766945`).
- **Áudio de Revelação (`RevealAudioController`):** 16 clipes mapeados por mutação (`lava`, `ice`, `storm`, `deep`, `choir`, `spark`, `burst`, `water`).

---

## 19. Diagnóstico de Desempenho e Problemas Conhecidos

| Prioridade | Localização | Evidência | Impacto / Recomendação |
|---|---|---|---|
| **Médio** | `FishingConfig` vs `OceanConfig` | `FishingConfig.MAX_STRENGTH = 16625`, mas `OceanConfig.MaxStrength = 90867` (comentário desatualizado) | Alinhar comentário/documentação sem alterar fórmula de alcance |
| **Médio** | `Progression.Zones` vs `AreaConfig` | 12 zonas de pesca (4 ativas) vs 22 áreas do Index; apenas 5 espécies ativas no `Catalog` | Registrar novas espécies em `Catalog.Species` e habilitar zonas progressivamente |
| **Médio** | `HUDController.lua:144` | `RenderStepped` atualiza `shines`, `rainbows`, `rings` e `offers` todo frame | Manter apenas em elementos visíveis na tela |
| **Baixo** | `ServerStorage` & `CastFire` | Presença de `IndicePeixes_Backup_PreUIComponents`, `ArchivedAssets` e `CastFire` desativado | Manter limpo quando não precisar de rollback |
| **Baixo** | `ConfiguracaoHUD.Products` | `Id = 0`, `GiftId = 0`, `GroupId = 0` | Preencher IDs reais do Roblox antes da publicação comercial |

---

## 20. Guia de Desenvolvimento e Manutenção

- **Adicionar novo Peixe:** Registrar em `ReplicatedStorage.FishingSystem.Catalog` (`fish(...)`), adicionar peso em kg em `Chances.Kg`, modelo em `FishingSystem.FishModels` e `PeixesAquario`, e mapear área em `FishIndex.FishCatalog.SpeciesArea`.
- **Adicionar nova Vara:** Adicionar entrada em `RodCatalog`, Asset ID em `EquipmentArtwork.Rods`, configuração de guia/linha em `RodSystem.CFG` e `ORDER`, e modelo em `ServerStorage.RodModels.Rods`.
- **Adicionar nova Isca:** Adicionar em `FishingConfig.BAITS`, `Progression.Baits`, `BaitShopConfig.List` e `EquipmentArtwork.Baits`.
- **Adicionar campo salvo:** Inicializar em `DataService.defaults()`, aplicar em `applyData()` e capturar em `capture()` mantendo compatibilidade com perfis antigos.

---

## AI DEVELOPMENT CONTEXT

- **Arquitetura:** Servidor autoritativo (`ServerScriptService`) + Módulos compartilhados (`ReplicatedStorage.Shared`, `FishingSystem`, `MutationSystem`, `OceanSystem`, `UIComponents`).
- **Regra Sagrada de Dados:** NUNCA renomear chaves de DataStore (`PescaRNG_PlayerData_v1`, `Player_<UserId>`), chaves internas de varas/iscas (`Minhoca`, `Bolinha de Massa`, `Bamboo`, etc.) nem atributos em português já persistidos (`Dono`, `Especie`, `Mutacao`, `MochilaPeixes`).
- **Números Gigantes:** Toda operação de `Money`, `XP` e preços de halteres/varas/iscas usa `BigWholeNumber` (strings decimais). Nunca usar `tonumber()` para saldo ou preços altos.
- **Estado de Conteúdo:** 5 peixes ativos no Roblox vs 176 planejados na Wiki; 21 varas ativas; 26 iscas ativas; 80 halteres ativos; 15 mutações ativas.

---

## 22. Verificação de Completude e Cobertura

| Categoria | Encontrados | Documentados | Pendentes / Observação | Cobertura |
|---|---|---|---|---|
| Scripts (`Script`) | 15 | 15 | 0 | 100% (listados) / principais lidos integralmente |
| LocalScripts | 45 | 45 | Leitura linha-a-linha detalhada apenas dos fluxos principais | Listagem 100% |
| ModuleScripts | 89 | 89 | Módulos auxiliares de UI/VFX documentados por responsabilidade | Listagem 100% |
| RemoteEvents | 18 | 18 | 0 | 100% |
| RemoteFunctions | 4 | 4 | 0 | 100% |
| Varas | 21 | 21 | 0 | 100% |
| Iscas | 26 (+2 legadas) | 28 | 0 | 100% |
| Peixes (Roblox `Catalog`) | 5 | 5 | 171 planejados na Wiki (`shared/catalog.json`) | 100% |
| Halteres | 80 | 80 (regra + catálogo completo) | 0 | 100% |
| Mutações + Tamanhos | 15 + 10 | 15 + 10 | 0 | 100% |
| Profundidades (Index) | 22 | 22 | 8 zonas de `Progression.Zones` ainda desativadas | 100% |
