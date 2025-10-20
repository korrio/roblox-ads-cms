# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Roblox Ads Rotation Network - A content management system for managing image assets used in a Roblox game. The system supports automatic rotation of advertisements displayed on in-game billboards.

## Repository Structure

This is an **asset-only repository** containing two types of advertising images:

- `billboard/` - Billboard images (1920×1080px landscape format)
- `square/` - Square images (1000×1000px or larger square format)

Images are named using the convention: `YYYY-MM-DD-description.jpg/png`

## Image Asset Guidelines

### Billboard Images
- **Dimensions**: 1920×1080px (16:9 aspect ratio)
- **Location**: `billboard/` directory
- **Formats**: JPG, PNG
- **Purpose**: Displayed on landscape billboards in the Roblox game

### Square Images
- **Dimensions**: 1000×1000px minimum (1:1 aspect ratio)
- **Location**: `square/` directory
- **Formats**: JPG, PNG
- **Purpose**: Displayed on square advertisement surfaces in the Roblox game

## File Naming Convention

All asset files follow this pattern:
```
YYYY-MM-DD-descriptive-name.ext
```

Examples:
- `2025-08-09-Petcho-PET-CLEAN113.jpg`
- `2025-05-30-petcho-6-Step-Banner.jpg`

## Working with Assets

### Adding New Assets

1. Ensure images meet dimension requirements:
   - Billboard: exactly 1920×1080px
   - Square: 1000×1000px or larger (must be square)

2. Name files using the date convention: `YYYY-MM-DD-description.ext`

3. Place files in the appropriate directory:
   - Landscape ads → `billboard/`
   - Square ads → `square/`

### Verifying Asset Dimensions

Check image dimensions using:
```bash
file billboard/*.jpg square/*.jpg
```

Or for specific files:
```bash
file path/to/image.jpg
```

## System Features

The Roblox game that consumes these assets supports:
- **Automatic Rotation**: Ads rotate automatically with configurable duration per ad
- **Multi-Billboard Support**: Multiple billboards rotate independently without overlap
- **Admin Panel**: View all ads with Active/Inactive status and duration settings

## Notes

- This repository contains only asset files - no code
- The actual rotation logic and admin panel exist in the Roblox game itself
- API integration uses ROBLOX_API_KEY for asset access
