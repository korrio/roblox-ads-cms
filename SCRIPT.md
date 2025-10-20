--[[
    BILLBOARD WITH EXTERNAL IMAGES - 3 SOLUTIONS
    
    วิธีที่ 1: ใช้ Asset Delivery API (แนะนำที่สุด!)
    วิธีที่ 2: ใช้ EditableImage (Beta Feature)
    วิธีที่ 3: Pre-upload Assets (แบบดั้งเดิม)
]]

-- ============================================
-- วิธีที่ 1: ASSET DELIVERY API (แนะนำ!)
-- ใช้ AssetService เพื่อ Upload รูปจาก URL
-- ============================================

--[[ SERVER SCRIPT - AssetService Method ]]

local AssetService = game:GetService("AssetService")
local HttpService = game:GetService("HttpService")

-- ฟังก์ชันอัพโหลดรูปจาก URL ไปยัง Roblox
local function uploadImageFromURL(imageUrl, imageName)
    local success, result = pcall(function()
        -- Note: ฟังก์ชันนี้ต้องการ API Key และอาจมีข้อจำกัด
        -- ใช้ได้กับ User-Generated Content เท่านั้น
        
        -- ดาวน์โหลดรูปจาก URL
        local imageData = HttpService:GetAsync(imageUrl)
        
        -- บันทึกเป็น Temporary Asset
        -- (ในเกมจริงต้องใช้ Asset Upload API ของ Roblox)
        
        return "rbxassetid://UPLOADED_ASSET_ID"
    end)
    
    if success then
        return result
    else
        warn("Failed to upload image: " .. tostring(result))
        return nil
    end
end

-- ปัญหา: วิธีนี้ต้องการ API Access และมีข้อจำกัด



-- ============================================
-- วิธีที่ 2: EDITABLE IMAGE (Beta - แนะนำ!)
-- ใช้ EditableImage ที่รองรับ External URLs
-- ============================================

--[[ SERVER SCRIPT - EditableImage Method ]]

local HttpService = game:GetService("HttpService")
local AssetService = game:GetService("AssetService")

-- ฟังก์ชันโหลดรูปจาก URL โดยใช้ EditableImage
local function loadImageFromURL(billboard, imageUrl)
    local surfaceGui = billboard:FindFirstChild("SurfaceGui")
    if not surfaceGui then return end
    
    local imageLabel = surfaceGui:FindFirstChild("AdImage")
    if not imageLabel then return end
    
    -- วิธีที่ 1: ใช้ EditableImage (ต้องเปิด Beta Features)
    local success, result = pcall(function()
        -- สร้าง EditableImage
        local editableImage = Instance.new("EditableImage")
        editableImage.Size = Vector2.new(1920, 1080)
        
        -- ดาวน์โหลดข้อมูลรูป
        local imageData = HttpService:GetAsync(imageUrl)
        
        -- โหลดข้อมูลเข้า EditableImage
        editableImage:ReadPixels(Vector2.new(0, 0), editableImage.Size, imageData)
        
        -- แปลงเป็น Content ID
        local contentId = editableImage:GetContentId()
        
        -- ตั้งค่าให้ ImageLabel
        imageLabel.Image = contentId
        
        return true
    end)
    
    if not success then
        warn("EditableImage failed: " .. tostring(result))
        -- Fallback to default image
        imageLabel.Image = "rbxassetid://DEFAULT_IMAGE_ID"
    end
end



-- ============================================
-- วิธีที่ 3: PRE-UPLOAD + DATABASE (ง่ายที่สุด!)
-- อัพโหลดรูปล่วงหน้า แล้วเก็บ Asset ID
-- ============================================

--[[ SERVER SCRIPT - Pre-upload Method ]]

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")

-- Database เก็บ Asset IDs ที่อัพโหลดไว้แล้ว
local ADS_DATABASE = {
    {
        Id = 1,
        Name = "Petchō App",
        ImageId = "rbxassetid://123456789", -- อัพโหลดผ่าน Roblox Creator Hub
        ExternalURL = "https://example.com/ad1.png", -- เก็บไว้เป็น Reference
        Duration = 10,
        Active = true
    },
    {
        Id = 2,
        Name = "Cool Product",
        ImageId = "rbxassetid://987654321",
        ExternalURL = "https://example.com/ad2.png",
        Duration = 8,
        Active = true
    }
}

-- ฟังก์ชันหมุนเวียนโฆษณา (เหมือนเดิม)
local function rotateBillboardAd(billboard)
    local surfaceGui = billboard:FindFirstChild("SurfaceGui")
    if not surfaceGui then return end
    
    local imageLabel = surfaceGui:FindFirstChild("AdImage")
    if not imageLabel then return end
    
    local currentAdIndex = 1
    
    while true do
        local currentAd = ADS_DATABASE[currentAdIndex]
        if not currentAd or not currentAd.Active then
            currentAdIndex = 1
            currentAd = ADS_DATABASE[1]
        end
        
        -- Fade Out
        local tweenService = game:GetService("TweenService")
        local fadeOut = tweenService:Create(
            imageLabel,
            TweenInfo.new(0.5, Enum.EasingStyle.Quad, Enum.EasingDirection.Out),
            {ImageTransparency = 1}
        )
        fadeOut:Play()
        fadeOut.Completed:Wait()
        
        -- เปลี่ยนรูป (ใช้ Asset ID ที่อัพโหลดไว้)
        imageLabel.Image = currentAd.ImageId
        
        -- Fade In
        local fadeIn = tweenService:Create(
            imageLabel,
            TweenInfo.new(0.5, Enum.EasingStyle.Quad, Enum.EasingDirection.In),
            {ImageTransparency = 0}
        )
        fadeIn:Play()
        fadeIn.Completed:Wait()
        
        print("Showing ad: " .. currentAd.Name)
        
        wait(currentAd.Duration)
        
        currentAdIndex = currentAdIndex + 1
        if currentAdIndex > #ADS_DATABASE then
            currentAdIndex = 1
        end
    end
end

-- เริ่มระบบ
local function startBillboards()
    local billboards = workspace:FindFirstChild("Billboards")
    if not billboards then return end
    
    for _, billboard in ipairs(billboards:GetChildren()) do
        spawn(function()
            rotateBillboardAd(billboard)
        end)
    end
end

wait(3)
startBillboards()



-- ============================================
-- วิธีที่ 4: WEBHOOK + AUTO UPLOAD SYSTEM
-- ใช้ External Server อัพโหลดรูปอัตโนมัติ
-- ============================================

--[[ 
ARCHITECTURE:

1. External Server (Node.js/Python):
   - รับ Image URL จากลูกค้า
   - ดาวน์โหลดรูป
   - อัพโหลดไปยัง Roblox ผ่าน Open Cloud API
   - ส่ง Asset ID กลับมา
   
2. Roblox Game:
   - เรียก External Server ผ่าน HttpService
   - รับ Asset ID
   - อัพเดท Billboard

Example External Server (Node.js):
```javascript
const express = require('express');
const axios = require('axios');
const FormData = require('form-data');

const app = express();

app.post('/upload-ad', async (req, res) => {
    const { imageUrl, apiKey } = req.body;
    
    // 1. Download image
    const imageResponse = await axios.get(imageUrl, {
        responseType: 'arraybuffer'
    });
    
    // 2. Upload to Roblox via Open Cloud API
    const formData = new FormData();
    formData.append('file', imageResponse.data, 'ad.png');
    
    const uploadResponse = await axios.post(
        'https://apis.roblox.com/assets/v1/assets',
        formData,
        {
            headers: {
                'x-api-key': apiKey,
                ...formData.getHeaders()
            }
        }
    );
    
    // 3. Return Asset ID
    res.json({
        assetId: uploadResponse.data.assetId
    });
});

app.listen(3000);
```

Roblox Script:
]]

local HttpService = game:GetService("HttpService")

local EXTERNAL_SERVER = "https://your-server.com"

-- ฟังก์ชันอัพโหลดผ่าน External Server
local function uploadAdFromURL(imageUrl)
    local success, response = pcall(function()
        return HttpService:PostAsync(
            EXTERNAL_SERVER .. "/upload-ad",
            HttpService:JSONEncode({
                imageUrl = imageUrl,
                apiKey = "YOUR_ROBLOX_API_KEY"
            }),
            Enum.HttpContentType.ApplicationJson
        )
    end)
    
    if success then
        local data = HttpService:JSONDecode(response)
        return "rbxassetid://" .. data.assetId
    else
        warn("Upload failed: " .. tostring(response))
        return nil
    end
end

-- ใช้งาน
local newAssetId = uploadAdFromURL("https://example.com/new-ad.png")
if newAssetId then
    -- อัพเดทโฆษณาใน Database
    table.insert(ADS_DATABASE, {
        Id = #ADS_DATABASE + 1,
        Name = "New Ad",
        ImageId = newAssetId,
        Duration = 10,
        Active = true
    })
end



-- ============================================
-- วิธีที่ 5: USER AVATAR THUMBNAILS (Hack!)
-- ใช้ Roblox Avatar Thumbnail API (จำกัดมาก)
-- ============================================

--[[ CLIENT SCRIPT ]]

local Players = game:GetService("Players")

-- ฟังก์ชันดึง Thumbnail ของผู้เล่น
local function getUserThumbnail(userId, size)
    size = size or "420x420"
    return "rbxthumb://type=AvatarHeadShot&id=" .. userId .. "&w=420&h=420"
end

-- ตัวอย่าง: แสดงรูปโปรไฟล์ของผู้เล่น
local function showPlayerAd(billboard, userId)
    local surfaceGui = billboard:FindFirstChild("SurfaceGui")
    if not surfaceGui then return end
    
    local imageLabel = surfaceGui:FindFirstChild("AdImage")
    if not imageLabel then return end
    
    imageLabel.Image = getUserThumbnail(userId)
end

-- ข้อจำกัด: ใช้ได้แค่รูป Avatar/Badge/GamePass/Group ของ Roblox เท่านั้น



-- ============================================
-- แนะนำ WORKFLOW ที่ดีที่สุด
-- ============================================

--[[
RECOMMENDED WORKFLOW:

สำหรับ Billboard Ads Network ที่ต้องการรับโฆษณาจากลูกค้า:

1. สร้าง Google Form/Website สำหรับรับโฆษณา
   - ลูกค้ากรอกข้อมูล
   - อัพโหลดรูปโฆษณา
   - ชำระเงิน (Robux/PayPal)

2. Manual Review & Upload
   - คุณตรวจสอบรูป (ไม่ผิดกฎ Roblox)
   - อัพโหลดไปที่ Roblox Creator Hub
   - คัดลอก Asset ID

3. Update Database in Game
   - ใช้ DataStore หรือ Admin Panel
   - เพิ่ม Ad ใหม่พร้อม Asset ID
   - เปิดใช้งาน

4. Automated Rotation
   - ระบบหมุนเวียนอัตโนมัติ
   - แสดงตาม Duration ที่กำหนด

PROS:
✅ ปลอดภัย 100% (ผ่าน Moderation)
✅ ไม่มีปัญหา TOS
✅ คุณควบคุมเนื้อหาได้ทั้งหมด
✅ Stable และไม่มี Rate Limit

CONS:
❌ ต้อง Manual Upload
❌ ใช้เวลาประมาณ 5-10 นาทีต่อโฆษณา
❌ รอ Moderation (24-48 ชั่วโมง)
]]

print("Billboard External Images Solutions Loaded!")



-- ============================================
-- HELPER: Mass Upload Script
-- ใช้เวลา Upload รูปหลายๆ ไฟล์พร้อมกัน
-- ============================================

--[[
Python Script for Batch Upload to Roblox:

```python
import requests
import os

ROBLOX_API_KEY = "YOUR_API_KEY"
UPLOAD_URL = "https://apis.roblox.com/assets/v1/assets"

def upload_image(file_path, name):
    with open(file_path, 'rb') as f:
        files = {'file': f}
        headers = {'x-api-key': ROBLOX_API_KEY}
        data = {
            'assetType': 'Decal',
            'displayName': name,
            'description': 'Billboard Advertisement'
        }
        
        response = requests.post(UPLOAD_URL, files=files, headers=headers, data=data)
        
        if response.status_code == 200:
            asset_id = response.json()['assetId']
            print(f"✓ Uploaded {name}: rbxassetid://{asset_id}")
            return asset_id
        else:
            print(f"✗ Failed {name}: {response.text}")
            return None

# Upload folder of images
ads_folder = "./ads"
for filename in os.listdir(ads_folder):
    if filename.endswith(('.png', '.jpg', '.jpeg')):
        filepath = os.path.join(ads_folder, filename)
        upload_image(filepath, filename)
```
]]