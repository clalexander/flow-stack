## [1.0.3](https://github.com/clalexander/flow-stack/compare/v1.0.2...v1.0.3) (2026-12-14)

### Bug Fixes

* **viewport:** make anchor and orientation drive transitions ([#145](https://github.com/clalexander/flow-stack/issues/145)) ([2b68874](https://github.com/clalexander/flow-stack/commit/2b688742af2da47900b44a5bdf6091e85172c3dc)), closes [#144](https://github.com/clalexander/flow-stack/issues/144) [#144](https://github.com/clalexander/flow-stack/issues/144)
* **viewport:** stop focusing on mount and focus the incoming scene ([#139](https://github.com/clalexander/flow-stack/issues/139)) ([6db3bb9](https://github.com/clalexander/flow-stack/commit/6db3bb9ea3012621bdc6f3043ae6f3c62d65f1fa)), closes [#128](https://github.com/clalexander/flow-stack/issues/128) [#128](https://github.com/clalexander/flow-stack/issues/128)
* **viewport:** stop the page jumping when focus moves during a transition ([#141](https://github.com/clalexander/flow-stack/issues/141)) ([043b626](https://github.com/clalexander/flow-stack/commit/043b6262f255dad52aac58f2422b67c72de72624)), closes [#139](https://github.com/clalexander/flow-stack/issues/139) [#128](https://github.com/clalexander/flow-stack/issues/128)

## [1.0.2](https://github.com/clalexander/flow-stack/compare/v1.0.1...v1.0.2) (2026-12-08)

### Bug Fixes

* **package:** declare only the ESM entry points the build produces ([#115](https://github.com/clalexander/flow-stack/issues/115)) ([bb55c2c](https://github.com/clalexander/flow-stack/commit/bb55c2c104b31c95532320efb213c9d82c024838)), closes [#44](https://github.com/clalexander/flow-stack/issues/44)

## [1.0.1](https://github.com/clalexander/flow-stack/compare/v1.0.0...v1.0.1) (2026-09-09)

# [1.0.0](https://github.com/clalexander/flow-stack/compare/v0.2.3...v1.0.0) (2026-09-03)


* build!: remove cjs support ([#44](https://github.com/clalexander/flow-stack/issues/44)) ([5fc7f5c](https://github.com/clalexander/flow-stack/commit/5fc7f5c474526b469c6a53cfb05d0657322c7e67))
* feat!: require Node 22.12 or newer ([#43](https://github.com/clalexander/flow-stack/issues/43)) ([419150e](https://github.com/clalexander/flow-stack/commit/419150e6c173d2fd433338821337baabe8042342))


### BREAKING CHANGES

* Remove CommonJS support
* Node 20 is no longer supported

## [0.2.3](https://github.com/clalexander/flow-stack/compare/v0.2.2...v0.2.3) (2026-06-23)


### Bug Fixes

* **peer-deps:** limit React peer range to tested majors ([b4e2803](https://github.com/clalexander/flow-stack/commit/b4e28030bd92effcff042cacdc8440a36512c88b))

## [0.2.2](https://github.com/clalexander/flow-stack/compare/v0.2.1...v0.2.2) (2026-05-05)


### Bug Fixes

* use overflow: clip on viewport to prevent scroll offset during transitions ([749d261](https://github.com/clalexander/flow-stack/commit/749d261e31ef0fa93236730d88e58b53e080b1a9))

## [0.2.1](https://github.com/clalexander/flow-stack/compare/v0.2.0...v0.2.1) (2026-05-04)


### Bug Fixes

* apply inline from-keyframe fallback on entering scenes ([48d33bc](https://github.com/clalexander/flow-stack/commit/48d33bc23929503441cafdb82f2e347fe58b3026))

# [0.2.0](https://github.com/clalexander/flow-stack/compare/v0.1.0...v0.2.0) (2026-04-22)


### Bug Fixes

* add undefined to transition keys to override definition when using presets ([55d2141](https://github.com/clalexander/flow-stack/commit/55d21415f8b4040c7b0253fd5deed5b793c160aa))
* keep the correct entries in view during back transitions ([d48e9f6](https://github.com/clalexander/flow-stack/commit/d48e9f60d76b50ffe233136791ea6da22f6f5853))
* return empty explicit timing keys when using preset ([e802a9f](https://github.com/clalexander/flow-stack/commit/e802a9f506610090a21bd7ffbfffafa64ea6805b))


### Features

* add preset name to transition resolver return type ([18f46cd](https://github.com/clalexander/flow-stack/commit/18f46cd23543443cfe111b0e9f34ee511971da2c))
* make scale more pronounced for fade-scale preset ([65cb84c](https://github.com/clalexander/flow-stack/commit/65cb84cd5390164eb19a87ae80f61b7a5bc41ab5))
* update support to React 18 ([4578218](https://github.com/clalexander/flow-stack/commit/4578218e2dcc5c01a75c0668fac8060b787f2bab))

# [0.1.0](https://github.com/clalexander/flow-stack/compare/v0.0.0...v0.1.0) (2026-04-15)


### Features

* add flow stack ([#2](https://github.com/clalexander/flow-stack/issues/2)) ([d6c9b43](https://github.com/clalexander/flow-stack/commit/d6c9b431826c7ef253407dde9320d637c78a215b))
