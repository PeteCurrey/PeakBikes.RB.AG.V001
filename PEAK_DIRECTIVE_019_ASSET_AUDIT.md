# PEAK DIRECTIVE 019 — ASSET AUDIT & PROVENANCE MANIFEST

**Audit Date:** 22 December 2026  
**Source Repository:** `PeteCurrey/alkotabikes.ag.v001`  
**Source Commit:** `cd46be557a395e43b91f8ea309b29eba94629140`  
**Destination Directory:** `public/images/brands/alkota/project-01/`  

---

## 1. Source Audit Findings

1. **Image Availability:** Verified `src/content/project01/media.ts` in `alkotabikes.ag.v001`. Note that `environmentImages.alpineTesting` has `src: null` (`ASSET_PENDING`) and was **not** fabricated or substituted.
2. **3D Model Status:** `docs/3D_ARCHITECTURE.md` and `Prompts/alkota-3d-asset-brief.md` confirm that `alkotabikes.ag.v001` contains a schematic procedural model (`SchematicBikeModel.tsx`) and **no** CAD-derived `.glb` asset (`/public/models/project01-chassis.glb` does not exist). Accordingly, Peak Bikes implements a **2.5D scroll-driven photographic experience** with an adapter boundary ready for future GLB ingestion.
3. **Engineering & Claims Status:** `src/content/project01/claims.ts` and `currentBaseline.ts` classify all 10 R00 engineering claims as `EVIDENCE_REQUIRED` (`PRE-PRODUCTION DEVELOPMENT`, Planned Race Programme 2027, Planned Production Launch 2028). All specifications are labelled with their exact development/provisional status.

---

## 2. Copied Asset Provenance Manifest

All 26 approved assets were copied locally into `public/images/brands/alkota/project-01/` (zero runtime hotlinking).

| # | Original Path (`alkotabikes.ag.v001`) | Destination Path (`Peak Bikes`) | Type | Usage | Status | SHA-256 |
|---|---|---|---|---|---|---|
| 1 | `public/brand/alkota-logo-dark.png` | `/images/brands/alkota/project-01/alkota-logo-dark.png` | Brand Logo | Light-surface ALKOTA wordmark | Approved | `f2e9334391dcb50ba206dbc9079f80815f4c34407d674460244a3110e0ab0486` |
| 2 | `public/brand/alkota-logo-light.png` | `/images/brands/alkota/project-01/alkota-logo-light.png` | Brand Logo | Dark-surface ALKOTA wordmark | Approved | `f2e9334391dcb50ba206dbc9079f80815f4c34407d674460244a3110e0ab0486` |
| 3 | `public/brand/alkota-monogram-dark.png` | `/images/brands/alkota/project-01/alkota-monogram-dark.png` | Monogram | Brand badge & directory mark | Approved | `b10069e28f39874d8810632d575c27a8bf46810b5166110487744e65e530bddf` |
| 4 | `public/images/project01-glacier-white-hero.jpg` | `/images/brands/alkota/project-01/project01-glacier-white-hero.jpg` | Product Photo | Flagship hero & Stage 1/5 (Glacier White) | `APPROVED_MASTER` | `204f1a7194e55e6d518892c61594947f5d2486df0af6dc7d4d598d3b29470213` |
| 5 | `public/images/project01-glacier-white.jpg` | `/images/brands/alkota/project-01/project01-glacier-white.jpg` | Product Photo | Showroom / Brand Hub hero | `APPROVED_MASTER` | `7b3fd891abe7e7ecf9e0e85a2c20098d63660bc922d4cdcd4ed3e6894cafa798` |
| 6 | `public/images/project01-naked-carbon-hero.jpg` | `/images/brands/alkota/project-01/project01-naked-carbon-hero.jpg` | Product Photo | Stage 1/5 (Naked Carbon finish) | `APPROVED_MASTER` | `cc191d5105d21753a0647e24fef7486c399845e9b5a06eeba8b26aadaf6ac45e` |
| 7 | `public/images/story/project01-naked-carbon-studio.png` | `/images/brands/alkota/project-01/project01-naked-carbon-studio.png` | Studio Photo | Flagship studio view (Naked Carbon) | `APPROVED_MASTER` | `8d3206a997513a619e809a85f366e1e5c34dc558bfccb8c7fa1c4eedc93d9dff` |
| 8 | `public/images/story/standalone-white-bike-presentation.jpg` | `/images/brands/alkota/project-01/standalone-white-bike-presentation.jpg` | Studio Photo | Stage 2 silhouette (Glacier White) | `APPROVED_SECONDARY` | `fa3769e35628923aff34ba7919d5dfec990b19537e56d20a44603222c64b8a12` |
| 9 | `public/images/story/standalone-black-bike-presentation.jpg` | `/images/brands/alkota/project-01/standalone-black-bike-presentation.jpg` | Studio Photo | Stage 2 silhouette (Naked Carbon) | `APPROVED_SECONDARY` | `959fe57ab5abdb16fd09d3d6c9ce5f91825597fe36db5f10beed799402a0f338` |
| 10 | `public/images/story/workshop-chassis-assembly.jpg` | `/images/brands/alkota/project-01/workshop-chassis-assembly.jpg` | Story Photo | Stage 3 suspension & chassis assembly | `APPROVED_MASTER` | `6e8c4a0a6a05aba768b759fa26ff971404e36f0fa24fe2abd915287c44cd1aba` |
| 11 | `public/images/story/carbon-fiber-layup-development.jpg` | `/images/brands/alkota/project-01/carbon-fiber-layup-development.jpg` | Story Photo | Engineering & Journal carbon layup | `APPROVED_MASTER` | `c407d185a7b52e7fc01d353320bf840b89f6fb1779004cc95fdb75f4ae612858` |
| 12 | `public/images/story/laboratory-stress-fatigue-bench.jpg` | `/images/brands/alkota/project-01/laboratory-stress-fatigue-bench.jpg` | Story Photo | Engineering testing & validation | `APPROVED_MASTER` | `bfc8b4f582cd1a86aa91e60b4c9040fb8e31cfcd1074dd181477d09446ab98ec` |
| 13 | `public/images/story/technical-cad-engineering-material.jpg` | `/images/brands/alkota/project-01/technical-cad-engineering-material.jpg` | Story Photo | Engineering CAD documentation | `APPROVED_MASTER` | `66cc26787de66b9840fbad799a8430f11a1435509c435fdc63785aaad59142c9` |
| 14 | `public/images/story/kinematic-dynamics-analysis.jpg` | `/images/brands/alkota/project-01/kinematic-dynamics-analysis.jpg` | Story Photo | Suspension kinematics preview | `APPROVED_MASTER` | `0c42cadef9d0af61a9723b6b8025b51028f6f25a01ad0e112574e2c61209d909` |
| 15 | `public/images/story/pete-currey-workshop-laboratory.jpg` | `/images/brands/alkota/project-01/pete-currey-workshop-laboratory.jpg` | Story Photo | Journal Entry 001 hero | `APPROVED_MASTER` | `8e4eeb0ce28aded47df88c4027315026a38b9b3f81ec4ba55beaf97077dabd5d` |
| 16 | `public/images/racing/alkota-racing-hero-action.jpg` | `/images/brands/alkota/project-01/alkota-racing-hero-action.jpg` | Action Photo | Journal Entry 002 / Brand story | `APPROVED_MASTER` | `43a942d0c08257d9001685043fa342044b7d1010071a8330445e55d5a01b4a13` |
| 17 | `public/images/components/fox-38-factory-dark.jpg` | `/images/brands/alkota/project-01/component-fox-38-factory.jpg` | Component | FOX 38 Factory | `AVAILABLE` | `c6028e5abbd6ef86ff3c4bafb1b084f2bbd90177cdd201b60e4d80a819b0f147` |
| 18 | `public/images/components/fox-float-x2-dark.jpg` | `/images/brands/alkota/project-01/component-fox-float-x2.jpg` | Component | FOX FLOAT X2 Factory | `AVAILABLE` | `460dc592713197f20e69937c002cb430b4b7ee1b48bac3e43db948af2e33733f` |
| 19 | `public/images/components/hope-evo-v6ti-dark.jpg` | `/images/brands/alkota/project-01/component-hope-evo-v6ti.jpg` | Component | Hope EVO V6Ti | `AVAILABLE` | `25264c294afdf61bbc9161dd0c1ed598365d3815d21dc7f4edb8fa0284c3f01b` |
| 20 | `public/images/components/hope-tr4-silver-alpine.jpg` | `/images/brands/alkota/project-01/component-hope-tr4.jpg` | Component | Hope TR4 | `AVAILABLE` | `9df95c14ccf2cfe858b2d0a5f72f28632507f8fbe78f8bc0f93de8eb8493cb32` |
| 21 | `public/images/components/dt-swiss-exc-1200-dark.jpg` | `/images/brands/alkota/project-01/component-dt-swiss-exc-1200.jpg` | Component | DT Swiss EXC 1200 | `AVAILABLE` | `37ffef9c5d408e8ade58c165e158882bcab9e60d1e1249f88acc0b1fba4919fb` |
| 22 | `public/images/components/maxxis-assegai-dark.jpg` | `/images/brands/alkota/project-01/component-maxxis-assegai.jpg` | Component | Maxxis Assegai | `AVAILABLE` | `51bdf9e8d70cfe8d95376a72e1603845cac2b1aa1ee9d6accecf46ef4fd5624c` |
| 23 | `public/images/components/maxxis-minion-dhr-dark.jpg` | `/images/brands/alkota/project-01/component-maxxis-minion-dhr.jpg` | Component | Maxxis Minion DHR II | `AVAILABLE` | `c49fa06ed02d58a58ba2d8dbaa59382a1a0c1aaf2b21a2e3c6e60a088d5073f0` |
| 24 | `public/images/components/sram-xx-eagle-axs-dark.jpg` | `/images/brands/alkota/project-01/component-sram-xx-eagle-axs.jpg` | Component | SRAM XX Eagle AXS Transmission | `AVAILABLE` | `b0a70b36a059f6c87d80cf32bcaa48fd922807111bc9f665181ef745f04f546f` |
| 25 | `public/images/components/renthal-fatbar-dark.jpg` | `/images/brands/alkota/project-01/component-renthal-fatbar.jpg` | Component | Renthal Fatbar Carbon | `AVAILABLE` | `282656caff42e98d2bd998729ca8850d3c7024a53e266d9397aa6fefcb8ab0aa` |
| 26 | `public/images/components/ergon-ge1-evo-dark.jpg` | `/images/brands/alkota/project-01/component-ergon-ge1-evo.jpg` | Component | Ergon GE1 Evo | `AVAILABLE` | `93aa4c0b452f3d8c12b0962ddf2e22fd50c7e288a5b5b7b7da9ad2ff15184ab8` |
