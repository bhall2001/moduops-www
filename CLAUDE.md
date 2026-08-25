# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ModuOps website - a static documentation and blog site for the ModuOps model railroad operations application. Built with Docusaurus and deployed to AWS via SST framework.

## Commands

```bash
# Install dependencies - ALWAYS from repo root, never inside moduops/
# This creates moduops/node_modules as symlinks into the root .pnpm store.
# Never `npm install` inside moduops/ - it builds a second, conflicting
# dependency tree. A `preinstall` guard now blocks it.
# If moduops/node_modules is missing, run this (unfiltered) - not a local install.
pnpm i

# Local development
pnpm start:moduops

# Type checking
pnpm typecheck

# Deploy to dev.moduops.com
pnpm run deploy

# Deploy to production (moduops.com)
pnpm run deploy:prod
```

## Architecture

- **pnpm monorepo** with workspaces defined in `pnpm-workspace.yaml`
- **Root package** (`package.json`): Contains SST configuration and monorepo scripts
- **moduops package** (`moduops/`): The Docusaurus static site
- **SST v3** (`sst.config.ts`): Deploys as AWS StaticSite, handles domain routing (production → moduops.com, other stages → {stage}.moduops.com)

## Key Directories

- `moduops/docs/` - Documentation markdown files
- `moduops/blog/` - Blog posts (format: `YYYY-MM-DD-name.md`)
- `moduops/src/` - React components, pages, and custom CSS
- `moduops/static/` - Static assets (images, favicon)

## Requirements

- Node.js 22+ (see `.nvmrc`)
- pnpm for package management
- AWS CLI configured for deployments
