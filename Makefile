.DEFAULT_GOAL := help

.PHONY: help install check build test test-browser test-all demo clean

help: ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-14s %s\n", $$1, $$2}'

install: ## Install dependencies with pnpm
	pnpm install

node_modules: package.json
	pnpm install
	@touch node_modules

check: node_modules ## Type-check TypeScript sources
	pnpm run check

build: check ## Build ESM, IIFE browser bundle, and .d.ts declarations into dist/
	pnpm run build

test: node_modules ## Run unit tests (simulation, idle timer, renderer cascade)
	pnpm test

test-browser: build ## Run headless Chromium E2E tests (WebGL, Canvas2D, CSS, idle/wake, mobile)
	pnpm run test:browser

test-all: check test test-browser ## Run type-check, unit tests, production build, and browser E2E tests

demo: build ## Serve interactive demo locally (http://127.0.0.1:4174)
	pnpm run demo

clean: ## Remove build artifacts
	rm -rf dist

publish:
	pnpm publish
