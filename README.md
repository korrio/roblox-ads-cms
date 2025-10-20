# Billboard CMS - Roblox Ads Manager

A simple web-based CMS for managing billboard and square advertisement images for Roblox games.

## Features

- 📁 Manage billboard (1920×1080) and square (1000×1000) ad images
- 📊 View statistics and ad status
- ✏️ Edit ad metadata (name, duration, Roblox Asset ID)
- 📤 Upload new ads directly through the web interface
- ☁️ **Automatic upload to Roblox** via Open Cloud API (optional)
- 🔄 Sync filesystem with database
- 📥 Export ads database as Lua table for Roblox
- 🎨 Clean Bootstrap UI with no authentication required

## Installation

1. Install Node.js (if not already installed)

2. Install dependencies:
```bash
npm install
```

3. Configure Roblox API (Optional - for automatic uploads):
   - Copy `.env.example` to `.env`
   - Get your API key from [Roblox Creator Hub](https://create.roblox.com/credentials)
   - Add your credentials to `.env`:
   ```
   ROBLOX_API_KEY=your_api_key_here
   ROBLOX_CREATOR_ID=your_user_id_here
   ```

## Usage

### Production Mode

Start the server:
```bash
npm start
```

### Development Mode (with auto-restart)

Start the server with nodemon (auto-restarts on file changes):
```bash
npm run dev
```

### Access the CMS

Open your browser and navigate to:
```
http://localhost:3000
```

The CMS will automatically load all existing images from the `billboard/` and `square/` directories.

## CMS Features

### Dashboard

- View all billboard and square ads
- See statistics: total ads, active ads, uploaded to Roblox
- Tab-based interface for different ad types

### Upload New Ads

1. Click the "Upload Ad" button
2. Select ad type (Billboard or Square)
3. Enter ad name and duration
4. Choose image file
5. Click Upload

### Edit Ads

1. Click "Edit" on any ad card
2. Update:
   - Ad name
   - Roblox Asset ID (manually enter or use automatic upload)
   - Duration in seconds
   - Active/Inactive status
   - Uploaded to Roblox status
3. **Upload to Roblox** (if API configured):
   - Click "Upload to Roblox" button
   - Image will be automatically uploaded via Roblox Open Cloud API
   - Asset ID will be auto-filled
4. Save changes

### Sync Database

Click the "Sync" button to scan the `billboard/` and `square/` directories and automatically add any new images to the database.

### Export to Lua

Click "Export Lua" to download a Lua file containing all active ads. This file can be used directly in your Roblox game script.

## Workflow: From CMS to Roblox Game

### Method 1: Automatic Upload (Recommended - if API configured)

1. **Add images to CMS**
   - Upload through web interface OR
   - Copy files to `billboard/` or `square/` directory and click "Sync"

2. **Upload to Roblox automatically**
   - Edit the ad in CMS
   - Click "Upload to Roblox" button
   - Wait for upload to complete (Asset ID auto-filled)
   - Save changes

3. **Export to Lua**
   - Click "Export Lua" button
   - Copy the generated code to your Roblox game script

### Method 2: Manual Upload

1. **Add images to CMS**
   - Upload through web interface OR
   - Copy files to `billboard/` or `square/` directory and click "Sync"

2. **Upload to Roblox Creator Hub manually**
   - Go to [Roblox Creator Hub](https://create.roblox.com/)
   - Upload the image as a Decal
   - Copy the Asset ID (e.g., `rbxassetid://123456789`)

3. **Update CMS with Asset ID**
   - Edit the ad in CMS
   - Paste the Roblox Asset ID
   - Mark as "Uploaded to Roblox"
   - Save changes

4. **Export to Lua**
   - Click "Export Lua" button
   - Copy the generated code to your Roblox game script

## API Endpoints

- `GET /api/ads` - Get all ads
- `GET /api/ads/:type` - Get ads by type (billboard/square)
- `GET /api/ads/:type/:id` - Get single ad
- `PUT /api/ads/:type/:id` - Update ad
- `DELETE /api/ads/:type/:id` - Delete ad
- `POST /api/upload` - Upload new ad
- `POST /api/sync` - Sync filesystem with database
- `GET /api/export/lua` - Export database as Lua
- `POST /api/upload-to-roblox/:type/:id` - Upload ad to Roblox via API
- `GET /api/roblox/status` - Check Roblox API configuration status

## File Structure

```
billboard-cms/
├── public/            # Web root
│   ├── billboard/     # Billboard images (1920×1080)
│   ├── square/        # Square images (1000×1000)
│   ├── index.html     # Web interface
│   └── app.js         # Frontend logic
├── server.js          # Express.js server
├── ads-database.json  # Ads metadata database
├── package.json
└── README.md
```

## Database Schema

```json
{
  "billboard": [
    {
      "id": 1,
      "name": "Ad Name",
      "filename": "2025-01-31-ad-name.jpg",
      "imageId": "rbxassetid://123456789",
      "duration": 10,
      "active": true,
      "uploadedToRoblox": false,
      "width": 1920,
      "height": 1080
    }
  ],
  "square": [...]
}
```

## Notes

- No authentication required - suitable for local/trusted network use
- Images are served directly from `public/billboard/` and `public/square/` directories
- Database is stored in `ads-database.json`
- File uploads follow the naming convention: `YYYY-MM-DD-description.ext`
- Image dimensions and aspect ratios are automatically detected and displayed

## Requirements

- Node.js 14+
- Modern web browser
- Images must be JPG or PNG format

## License

ISC
