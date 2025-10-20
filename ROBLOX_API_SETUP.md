# Roblox API Setup Guide

This guide will help you configure the automatic upload to Roblox feature using the Open Cloud API.

## Step 1: Get Your Roblox API Key

1. Go to [Roblox Creator Dashboard](https://create.roblox.com/credentials)
2. Click **"CREATE API KEY"**
3. Configure your API key:
   - **Name**: Billboard CMS (or any name you prefer)
   - **API System**: Select **"Assets API"**
   - **Access Permissions**:
     - Select **"Create"** for Assets
   - **Accepted IP Addresses**: Leave blank for testing (or add your server IP for production)
   - **Expiration**: Choose your preferred expiration date

4. Click **"Save & Generate Key"**
5. **IMPORTANT**: Copy the API key immediately - you won't be able to see it again!

## Step 2: Get Your Creator ID (User ID)

1. Go to your Roblox profile: https://www.roblox.com/users/YOUR_USERNAME/profile
2. Look at the URL in your browser
3. Your User ID is the number in the URL: `https://www.roblox.com/users/123456789/profile`
4. In this example, `123456789` is your User ID

**OR**

1. Visit: https://www.roblox.com/users/profile
2. The page will redirect to your profile with your User ID in the URL

## Step 3: Configure the CMS

1. Open the `.env` file in your billboard-cms directory
2. Add your credentials:

```
ROBLOX_API_KEY=your_actual_api_key_here
ROBLOX_CREATOR_ID=your_user_id_here
PORT=3000
```

Example:
```
ROBLOX_API_KEY=aXzryamgn0eslleQRo3Mm+mLzzDUbOUInAPTuvg7ttR2tMGTZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaGRXUWlPaUpTYjJKc2IzaEpiblJsY201aGJDSXNJbWx6Y3lJNklrTnNiM1ZrUVhWMGFHVnVkR2xqWVhScGIyNVRaWEoyYVdObElpd2lZbUZ6WlVGd2FVdGxlU0k2SW1GWWVuSjVZVzFuYmpCbGMyeHNaVkZTYnpOTmJTdHRUSHA2UkZWaVQxVkpia0ZRVkhWMlp6ZDBkRkl5ZEUxSFZDSXNJbTkzYm1WeVNXUWlPaUk1TnpFeU5qSTFNRFk0SWl3aVpYaHdJam94TnpZd09UTXdORFU0TENKcFlYUWlPakUzTmpBNU1qWTROVGdzSW01aVppSTZNVGMyTURreU5qZzFPSDAuZVdkd3N6UXdqSDBaa0R2T2xEdW1PRTlrVldpcWszX01CYkRVOTRvTmdnbXZvMHIxTlZsZGY3QjZjNVFvT3AzY2JpcjlIbnB2azN2YlZ6azRCV2FUV3VYV3BWUWFyUTVqMkFkcWFxS09mYmI2RzEwLWh2cnJQQV9NVFZ5M214MmF0SDQ4ZzR0RVduWUZXd0w5UEpNcVVSSlRuYWNOcWlGY2Q4dWZUdEhPM0FTSWxsejJQdjd4eWtCR1JFdS1vVklIc2ZmZTJUb21yYTdhRjFzYmppWHNIYlk2YmxWSXAxNWU4TXk1WjJrSEdYbk81WWNRTXNMVVBNNU9TbU5yTzZBWmstLWhoUlQ0V0lhQXZHUjZ3dU5iWm56NFZjbmhJNkR3RVNXNDdWUUZJcEROa1ZjeHRYS1FuLXBFVW5sS0Jic01VRUR3clA4MU5SRGxHWDNSckt0QXZR
ROBLOX_CREATOR_ID=971262506
PORT=3000
```

3. Save the `.env` file

## Step 4: Restart the Server

1. Stop the server if it's running (Ctrl+C)
2. Start it again:
```bash
npm start
```

## Step 5: Test the Upload Feature

1. Open the CMS: http://localhost:3000
2. Click on any ad to edit it
3. Click the **"Upload to Roblox"** button
4. Wait for the upload to complete
5. The Asset ID will be automatically filled in
6. Click "Save Changes"

## Troubleshooting

### Error: "Roblox API credentials not configured"
- Make sure your `.env` file exists and contains both `ROBLOX_API_KEY` and `ROBLOX_CREATOR_ID`
- Restart the server after modifying `.env`

### Error: "Invalid API Key"
- Check that you copied the entire API key correctly
- Make sure you selected "Assets API" when creating the key
- Verify the API key hasn't expired

### Error: "Permission denied"
- Ensure you granted "Create" permission for Assets when creating the API key
- Try creating a new API key with the correct permissions

### Upload is slow
- This is normal! Roblox's moderation process can take time
- The upload typically takes 5-30 seconds
- Wait for the success message before closing the modal

## Security Notes

- **Never share your API key** with anyone
- **Never commit `.env`** to version control (it's in `.gitignore`)
- Keep your API key secure like a password
- You can revoke/regenerate your API key anytime from the Creator Dashboard

## Additional Resources

- [Roblox Open Cloud Documentation](https://create.roblox.com/docs/cloud/open-cloud)
- [Assets API Reference](https://create.roblox.com/docs/cloud/reference/assets)
