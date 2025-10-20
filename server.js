require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const cors = require('cors');
const axios = require('axios');
const FormData = require('form-data');
const sizeOf = require('image-size');
const winston = require('winston');

// Configure Winston logger
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.errors({ stack: true }),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
            let log = `${timestamp} [${level.toUpperCase()}] ${message}`;
            if (Object.keys(meta).length > 0) {
                log += ` ${JSON.stringify(meta, null, 2)}`;
            }
            return log;
        })
    ),
    transports: [
        new winston.transports.File({ filename: 'app.log' }),
        new winston.transports.Console()
    ]
});

const app = express();
const PORT = process.env.PORT || 3000;
const ROBLOX_API_KEY = process.env.ROBLOX_API_KEY;
const ROBLOX_CREATOR_ID = process.env.ROBLOX_CREATOR_ID;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Multer configuration for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const type = req.body.type || 'billboard';
        cb(null, `./public/${type}/`);
    },
    filename: function (req, file, cb) {
        const date = new Date().toISOString().split('T')[0];
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext)
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, '-');
        cb(null, `${date}-${name}${ext}`);
    }
});

const upload = multer({ storage: storage });

// Database file path
const DB_FILE = './ads-database.json';

// Read database
function readDatabase() {
    try {
        const data = fs.readFileSync(DB_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading database:', error);
        return { billboard: [], square: [] };
    }
}

// Write database
function writeDatabase(data) {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('Error writing database:', error);
        return false;
    }
}

// Get next ID for a type
function getNextId(type) {
    const db = readDatabase();
    const items = db[type] || [];
    if (items.length === 0) return 1;
    return Math.max(...items.map(item => item.id)) + 1;
}

// API Routes

// Get all ads
app.get('/api/ads', (req, res) => {
    const db = readDatabase();
    res.json(db);
});

// Get ads by type (billboard or square)
app.get('/api/ads/:type', (req, res) => {
    const { type } = req.params;
    const db = readDatabase();

    if (!db[type]) {
        return res.status(404).json({ error: 'Type not found' });
    }

    res.json(db[type]);
});

// Get single ad
app.get('/api/ads/:type/:id', (req, res) => {
    const { type, id } = req.params;
    const db = readDatabase();

    if (!db[type]) {
        return res.status(404).json({ error: 'Type not found' });
    }

    const ad = db[type].find(a => a.id === parseInt(id));
    if (!ad) {
        return res.status(404).json({ error: 'Ad not found' });
    }

    res.json(ad);
});

// Update ad
app.put('/api/ads/:type/:id', (req, res) => {
    const { type, id } = req.params;
    const updates = req.body;
    const db = readDatabase();

    if (!db[type]) {
        return res.status(404).json({ error: 'Type not found' });
    }

    const index = db[type].findIndex(a => a.id === parseInt(id));
    if (index === -1) {
        return res.status(404).json({ error: 'Ad not found' });
    }

    db[type][index] = { ...db[type][index], ...updates };

    if (writeDatabase(db)) {
        res.json(db[type][index]);
    } else {
        res.status(500).json({ error: 'Failed to save changes' });
    }
});

// Delete ad
app.delete('/api/ads/:type/:id', (req, res) => {
    const { type, id } = req.params;
    const db = readDatabase();

    if (!db[type]) {
        return res.status(404).json({ error: 'Type not found' });
    }

    const index = db[type].findIndex(a => a.id === parseInt(id));
    if (index === -1) {
        return res.status(404).json({ error: 'Ad not found' });
    }

    // Optionally delete the file
    const ad = db[type][index];
    const filePath = path.join(__dirname, 'public', type, ad.filename);
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
    }

    db[type].splice(index, 1);

    if (writeDatabase(db)) {
        res.json({ message: 'Ad deleted successfully' });
    } else {
        res.status(500).json({ error: 'Failed to delete ad' });
    }
});

// Upload new ad
app.post('/api/upload', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    const { type, name, duration, active, imageId } = req.body;

    if (!type || (type !== 'billboard' && type !== 'square')) {
        return res.status(400).json({ error: 'Invalid type. Must be billboard or square' });
    }

    const db = readDatabase();

    // Get image dimensions
    let dimensions = { width: 0, height: 0 };
    try {
        dimensions = sizeOf(req.file.path);
    } catch (error) {
        console.error('Error reading image dimensions:', error);
    }

    const newAd = {
        id: getNextId(type),
        name: name || req.file.filename,
        filename: req.file.filename,
        imageId: imageId || '',
        duration: parseInt(duration) || 10,
        active: active === 'true' || active === true,
        uploadedToRoblox: false,
        width: dimensions.width,
        height: dimensions.height
    };

    db[type].push(newAd);

    if (writeDatabase(db)) {
        res.json(newAd);
    } else {
        res.status(500).json({ error: 'Failed to save ad to database' });
    }
});

// Scan directories and sync with database
app.post('/api/sync', (req, res) => {
    const db = readDatabase();
    let newAds = 0;
    let updatedAds = 0;

    ['billboard', 'square'].forEach(type => {
        const dirPath = path.join(__dirname, 'public', type);

        if (!fs.existsSync(dirPath)) {
            return;
        }

        const files = fs.readdirSync(dirPath)
            .filter(file => /\.(jpg|jpeg|png)$/i.test(file));

        files.forEach(filename => {
            const filePath = path.join(dirPath, filename);
            const existingIndex = db[type].findIndex(ad => ad.filename === filename);

            // Get image dimensions
            let dimensions = { width: 0, height: 0 };
            try {
                dimensions = sizeOf(filePath);
            } catch (error) {
                console.error(`Error reading dimensions for ${filename}:`, error);
            }

            if (existingIndex === -1) {
                // Add new ad
                const newAd = {
                    id: getNextId(type),
                    name: filename.replace(/\.(jpg|jpeg|png)$/i, ''),
                    filename: filename,
                    imageId: '',
                    duration: 10,
                    active: true,
                    uploadedToRoblox: false,
                    width: dimensions.width,
                    height: dimensions.height
                };

                db[type].push(newAd);
                newAds++;
            } else if (!db[type][existingIndex].width || !db[type][existingIndex].height) {
                // Update existing ad with dimensions if missing
                db[type][existingIndex].width = dimensions.width;
                db[type][existingIndex].height = dimensions.height;
                updatedAds++;
            }
        });
    });

    if (writeDatabase(db)) {
        res.json({
            message: `Synced successfully. Added ${newAds} new ads. Updated ${updatedAds} ads with dimensions.`,
            newAds,
            updatedAds
        });
    } else {
        res.status(500).json({ error: 'Failed to sync database' });
    }
});

// Export database as Lua table
app.get('/api/export/lua', (req, res) => {
    const db = readDatabase();

    let lua = '-- Auto-generated Billboard Ads Database\n';
    lua += '-- Generated at: ' + new Date().toISOString() + '\n\n';
    lua += 'local ADS_DATABASE = {\n';

    const allAds = [...db.billboard, ...db.square].filter(ad => ad.active);

    allAds.forEach((ad, index) => {
        lua += '    {\n';
        lua += `        Id = ${ad.id},\n`;
        lua += `        Name = "${ad.name}",\n`;
        lua += `        ImageId = "${ad.imageId || 'rbxassetid://0'}",\n`;
        lua += `        Duration = ${ad.duration},\n`;
        lua += `        Active = ${ad.active},\n`;
        lua += `        Type = "${db.billboard.includes(ad) ? 'billboard' : 'square'}"\n`;
        lua += '    }' + (index < allAds.length - 1 ? ',' : '') + '\n';
    });

    lua += '}\n\n';
    lua += 'return ADS_DATABASE\n';

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', 'attachment; filename="ads-database.lua"');
    res.send(lua);
});

// Upload ad to Roblox
app.post('/api/upload-to-roblox/:type/:id', async (req, res) => {
    const { type, id } = req.params;

    logger.info('=== UPLOAD TO ROBLOX REQUEST ===');
    logger.info(`Request received for ${type} ad #${id}`);

    if (!ROBLOX_API_KEY || !ROBLOX_CREATOR_ID) {
        logger.error('Roblox API credentials not configured');
        logger.error(`ROBLOX_API_KEY exists: ${!!ROBLOX_API_KEY}`);
        logger.error(`ROBLOX_CREATOR_ID exists: ${!!ROBLOX_CREATOR_ID}`);
        return res.status(400).json({
            error: 'Roblox API credentials not configured. Please set ROBLOX_API_KEY and ROBLOX_CREATOR_ID in .env file'
        });
    }

    logger.info(`API Key length: ${ROBLOX_API_KEY.length}`);
    logger.info(`Creator ID: ${ROBLOX_CREATOR_ID}`);

    const db = readDatabase();
    const ad = db[type]?.find(a => a.id === parseInt(id));

    if (!ad) {
        logger.error(`Ad not found: ${type} #${id}`);
        return res.status(404).json({ error: 'Ad not found' });
    }

    logger.info(`Ad found: ${ad.name} (${ad.filename})`);

    const imagePath = path.join(__dirname, 'public', type, ad.filename);
    logger.info(`Image path: ${imagePath}`);

    if (!fs.existsSync(imagePath)) {
        logger.error(`Image file not found at: ${imagePath}`);
        return res.status(404).json({ error: 'Image file not found' });
    }

    try {
        // Read the image file
        const imageBuffer = fs.readFileSync(imagePath);
        logger.info(`Image file read successfully. Size: ${imageBuffer.length} bytes`);

        // Create form data
        const requestPayload = {
            assetType: 'Decal',
            displayName: ad.name,
            description: `Billboard advertisement - ${ad.name}`,
            creationContext: {
                creator: {
                    userId: ROBLOX_CREATOR_ID
                }
            }
        };

        logger.info('Request payload:', requestPayload);

        const formData = new FormData();
        formData.append('request', JSON.stringify(requestPayload));
        formData.append('fileContent', imageBuffer, {
            filename: ad.filename,
            contentType: ad.filename.endsWith('.png') ? 'image/png' : 'image/jpeg'
        });

        logger.info(`Content-Type: ${ad.filename.endsWith('.png') ? 'image/png' : 'image/jpeg'}`);

        // Upload to Roblox
        logger.info('📤 Uploading to Roblox API...');

        const response = await axios.post(
            'https://apis.roblox.com/assets/v1/assets',
            formData,
            {
                headers: {
                    'x-api-key': ROBLOX_API_KEY,
                    ...formData.getHeaders()
                }
            }
        );

        logger.info(`Roblox API response status: ${response.status}`);
        logger.info('Response headers:', response.headers);

        // Extract asset ID from response
        const assetData = response.data;
        logger.info('Full Roblox API response:', assetData);

        let assetId = '';

        // Check if response is an operation (async upload)
        if (assetData.path && assetData.operationId && !assetData.done) {
            logger.info('Received async operation response. Starting to poll...');
            logger.info(`Operation ID: ${assetData.operationId}`);
            logger.info(`Operation path: ${assetData.path}`);

            // Poll the operation until complete
            const operationUrl = `https://apis.roblox.com/assets/v1/${assetData.path}`;
            let pollCount = 0;
            const maxPolls = 60; // Max 60 attempts (60 seconds)

            while (pollCount < maxPolls) {
                await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
                pollCount++;

                logger.info(`Polling operation... Attempt ${pollCount}/${maxPolls}`);

                const pollResponse = await axios.get(operationUrl, {
                    headers: {
                        'x-api-key': ROBLOX_API_KEY
                    }
                });

                logger.info('Poll response:', pollResponse.data);

                if (pollResponse.data.done) {
                    logger.info('Operation completed!');

                    if (pollResponse.data.response && pollResponse.data.response.assetId) {
                        assetId = `rbxassetid://${pollResponse.data.response.assetId}`;
                        logger.info(`Asset ID from operation: ${assetId}`);
                        break;
                    } else {
                        logger.error('Operation done but no asset ID in response!');
                        logger.error('Final response:', pollResponse.data);
                    }
                }
            }

            if (!assetId) {
                logger.error('Operation timeout or no asset ID received after polling');
            }
        } else if (assetData.assetId) {
            // Direct asset ID (old API format)
            assetId = `rbxassetid://${assetData.assetId}`;
            logger.info(`Asset ID extracted from assetData.assetId: ${assetId}`);
        } else if (assetData.path && !assetData.operationId) {
            // Path format without operation
            const match = assetData.path.match(/assets\/(\d+)/);
            if (match) {
                assetId = `rbxassetid://${match[1]}`;
                logger.info(`Asset ID extracted from path: ${assetId}`);
            }
        } else {
            logger.warn('No asset ID found in response!');
            logger.warn('Response keys:', Object.keys(assetData));
        }

        logger.info(`✅ Upload Successful! Asset ID: ${assetId}`);

        // Update database
        const adIndex = db[type].findIndex(a => a.id === parseInt(id));
        logger.info(`Updating database entry at index ${adIndex}`);

        db[type][adIndex].imageId = assetId;
        db[type][adIndex].uploadedToRoblox = true;

        writeDatabase(db);
        logger.info(`💾 Database updated for ad: ${ad.name}`);

        res.json({
            success: true,
            message: 'Successfully uploaded to Roblox',
            assetId: assetId,
            response: assetData
        });

    } catch (error) {
        logger.error('❌ Upload Failed!');
        logger.error(`Ad: ${ad?.name || 'Unknown'}`);
        logger.error(`Error message: ${error.message}`);

        if (error.response) {
            logger.error(`HTTP Status: ${error.response.status}`);
            logger.error(`Response data:`, error.response.data);
            logger.error(`Response headers:`, error.response.headers);
        } else if (error.request) {
            logger.error('No response received from Roblox API');
            logger.error('Request:', error.request);
        } else {
            logger.error('Error setting up request:', error.message);
        }

        logger.error('Full error:', error);

        res.status(500).json({
            error: 'Failed to upload to Roblox',
            details: error.response?.data || error.message
        });
    }
});

// Check Roblox API configuration
app.get('/api/roblox/status', (req, res) => {
    res.json({
        configured: !!(ROBLOX_API_KEY && ROBLOX_CREATOR_ID),
        hasApiKey: !!ROBLOX_API_KEY,
        hasCreatorId: !!ROBLOX_CREATOR_ID
    });
});

// Proxy endpoint for Roblox Thumbnail API (to avoid CORS issues)
app.get('/api/thumbnail/:assetId', async (req, res) => {
    const { assetId } = req.params;

    // Validate asset ID
    if (!/^\d+$/.test(assetId)) {
        return res.status(400).json({ error: 'Invalid asset ID' });
    }

    try {
        const thumbnailUrl = `https://thumbnails.roblox.com/v1/assets?assetIds=${assetId}&size=768x432&format=Png`;
        const response = await axios.get(thumbnailUrl);
        res.json(response.data);
    } catch (error) {
        logger.error('Thumbnail fetch error:', error.message);
        res.status(500).json({
            error: 'Failed to fetch thumbnail from Roblox',
            details: error.message
        });
    }
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🎬 Billboard CMS Server Started!`);
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log(`📁 Managing: public/billboard/ and public/square/ directories\n`);
});
