// API Base URL
const API_URL = '/api';

// Load ads on page load
document.addEventListener('DOMContentLoaded', () => {
    loadAds();
});

// Load all ads
async function loadAds() {
    try {
        const response = await fetch(`${API_URL}/ads`);
        const data = await response.json();

        renderAds('billboard', data.billboard);
        renderAds('square', data.square);
        updateStats(data);
    } catch (error) {
        console.error('Error loading ads:', error);
        showAlert('Failed to load ads', 'danger');
    }
}

// Render ads for a specific type
function renderAds(type, ads) {
    const container = document.getElementById(`${type}Ads`);
    container.innerHTML = '';

    if (!ads || ads.length === 0) {
        container.innerHTML = `
            <div class="col-12">
                <div class="alert alert-info">
                    No ${type} ads found. Upload some images or click "Sync" to scan the directory.
                </div>
            </div>
        `;
        return;
    }

    ads.forEach(ad => {
        const card = createAdCard(type, ad);
        container.appendChild(card);
    });
}

// Calculate aspect ratio
function getAspectRatio(width, height) {
    if (!width || !height) return 'Unknown';

    // Calculate GCD for simplified ratio
    function gcd(a, b) {
        return b === 0 ? a : gcd(b, a % b);
    }

    const divisor = gcd(width, height);
    const ratioW = width / divisor;
    const ratioH = height / divisor;

    // Return common aspect ratios in readable format
    if (ratioW === 16 && ratioH === 9) return '16:9';
    if (ratioW === 4 && ratioH === 3) return '4:3';
    if (ratioW === 1 && ratioH === 1) return '1:1';
    if (ratioW === 3 && ratioH === 2) return '3:2';
    if (ratioW === 21 && ratioH === 9) return '21:9';

    // For other ratios, return simplified or decimal
    if (ratioW < 100 && ratioH < 100) {
        return `${ratioW}:${ratioH}`;
    }

    return `${(width / height).toFixed(2)}:1`;
}

// Create ad card element
function createAdCard(type, ad) {
    const col = document.createElement('div');
    col.className = 'col-md-4 col-lg-3';

    const imageUrl = `/${type}/${ad.filename}`;

    // Get aspect ratio info
    const aspectRatio = getAspectRatio(ad.width, ad.height);
    const dimensions = ad.width && ad.height ? `${ad.width}×${ad.height}` : 'Unknown';

    // Determine upload status display
    let uploadStatusHTML = '';
    if (ad.imageId && ad.imageId.trim() !== '') {
        if (ad.uploadedToRoblox) {
            uploadStatusHTML = `
                <div class="alert alert-success p-2 mb-2 small">
                    <i class="bi bi-check-circle-fill"></i> Uploaded
                </div>
            `;
        } else {
            uploadStatusHTML = `
                <div class="alert alert-warning p-2 mb-2 small">
                    <i class="bi bi-exclamation-triangle-fill"></i> Asset ID set
                </div>
            `;
        }
    } else {
        uploadStatusHTML = `
            <div class="alert alert-secondary p-2 mb-2 small">
                <i class="bi bi-cloud-upload"></i> Not uploaded
            </div>
        `;
    }

    col.innerHTML = `
        <div class="card ad-card">
            <div class="position-relative">
                <img src="${imageUrl}" class="ad-thumbnail" alt="${ad.name}" onclick="previewImage('${imageUrl}', '${ad.name}')">
                <span class="badge ${ad.active ? 'bg-success' : 'bg-secondary'} status-badge">
                    ${ad.active ? 'Active' : 'Inactive'}
                </span>
            </div>
            <div class="card-body">
                <h6 class="card-title text-truncate" title="${ad.name}">${ad.name}</h6>
                <p class="card-text small text-muted mb-2">
                    <i class="bi bi-clock"></i> ${ad.duration}s
                </p>
                <p class="card-text small mb-2">
                    <strong><i class="bi bi-aspect-ratio"></i> ${aspectRatio}</strong>
                    <br>
                    <span class="text-muted">${dimensions}px</span>
                </p>
                ${uploadStatusHTML}
                ${ad.imageId ? `<p class="card-text small mb-2"><code class="text-truncate d-block" style="max-width: 100%;" title="${ad.imageId}">${ad.imageId}</code></p>` : ''}
                <div class="d-flex gap-2">
                    <button class="btn btn-sm btn-outline-primary flex-grow-1" onclick="editAd('${type}', ${ad.id})">
                        <i class="bi bi-pencil"></i> Edit
                    </button>
                    ${ad.imageId && ad.imageId.trim() !== '' ? `
                        <button class="btn btn-sm btn-outline-success" onclick="copyAssetId('${ad.imageId}')" title="Copy Asset ID">
                            <i class="bi bi-clipboard"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;

    return col;
}

// Update statistics
function updateStats(data) {
    const billboardCount = data.billboard.length;
    const squareCount = data.square.length;
    const activeCount = [...data.billboard, ...data.square].filter(ad => ad.active).length;
    const uploadedCount = [...data.billboard, ...data.square].filter(ad => ad.uploadedToRoblox).length;

    document.getElementById('billboardCount').textContent = billboardCount;
    document.getElementById('squareCount').textContent = squareCount;
    document.getElementById('activeCount').textContent = activeCount;
    document.getElementById('uploadedCount').textContent = uploadedCount;
}

// Preview image
function previewImage(imageUrl, name) {
    document.getElementById('previewTitle').textContent = name;
    document.getElementById('previewImage').src = imageUrl;
    new bootstrap.Modal(document.getElementById('previewModal')).show();
}

// Upload new ad
async function uploadAd() {
    const form = document.getElementById('uploadForm');
    const formData = new FormData();

    // Get form values
    const type = form.querySelector('[name="type"]').value;
    const name = form.querySelector('[name="name"]').value;
    const image = form.querySelector('[name="image"]').files[0];
    const duration = form.querySelector('[name="duration"]').value;
    const active = form.querySelector('[name="active"]').checked;

    if (!image) {
        showAlert('Please select an image file', 'warning');
        return;
    }

    // Append to FormData
    formData.append('type', type);
    formData.append('name', name);
    formData.append('image', image);
    formData.append('duration', duration);
    formData.append('active', active);

    try {
        const response = await fetch(`${API_URL}/upload`, {
            method: 'POST',
            body: formData
        });

        if (response.ok) {
            showAlert('Ad uploaded successfully!', 'success');
            bootstrap.Modal.getInstance(document.getElementById('uploadModal')).hide();
            form.reset();
            loadAds();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Upload failed', 'danger');
        }
    } catch (error) {
        console.error('Upload error:', error);
        showAlert('Upload failed', 'danger');
    }
}

// Edit ad
async function editAd(type, id) {
    try {
        const response = await fetch(`${API_URL}/ads/${type}/${id}`);
        const ad = await response.json();

        // Populate edit form
        document.getElementById('editType').value = type;
        document.getElementById('editId').value = id;
        document.getElementById('editName').value = ad.name;
        document.getElementById('editImageId').value = ad.imageId || '';
        document.getElementById('editDuration').value = ad.duration;
        document.getElementById('editActive').checked = ad.active;
        document.getElementById('editUploaded').checked = ad.uploadedToRoblox;

        // Check for existing Roblox Asset ID
        const statusDiv = document.getElementById('uploadStatus');
        const uploadBtn = document.getElementById('uploadToRobloxBtn');

        statusDiv.className = 'alert d-none'; // Reset status
        statusDiv.textContent = '';

        if (ad.imageId && ad.imageId.trim() !== '') {
            // Asset ID exists
            if (ad.uploadedToRoblox) {
                statusDiv.className = 'alert alert-success';
                statusDiv.innerHTML = `
                    <i class="bi bi-check-circle-fill"></i>
                    <strong>Already uploaded to Roblox</strong><br>
                    Asset ID: <code>${ad.imageId}</code><br>
                    <small class="text-muted">You can re-upload to update the asset</small>
                `;
            } else {
                statusDiv.className = 'alert alert-warning';
                statusDiv.innerHTML = `
                    <i class="bi bi-exclamation-triangle-fill"></i>
                    <strong>Asset ID found (manually entered)</strong><br>
                    Asset ID: <code>${ad.imageId}</code><br>
                    <small class="text-muted">Mark as "Uploaded to Roblox" if this is correct</small>
                `;
            }
        } else {
            // No Asset ID - ready to upload
            statusDiv.className = 'alert alert-info';
            statusDiv.innerHTML = `
                <i class="bi bi-info-circle-fill"></i>
                <strong>Not uploaded to Roblox yet</strong><br>
                <small class="text-muted">Click "Upload to Roblox" to automatically upload this image</small>
            `;
        }

        // Show modal
        new bootstrap.Modal(document.getElementById('editModal')).show();

        // Automatically preview the asset if it has an imageId
        if (ad.imageId && ad.imageId.trim() !== '') {
            setTimeout(() => {
                previewRobloxAsset();
            }, 100);
        }
    } catch (error) {
        console.error('Error loading ad:', error);
        showAlert('Failed to load ad details', 'danger');
    }
}

// Save edit
async function saveEdit() {
    const type = document.getElementById('editType').value;
    const id = document.getElementById('editId').value;

    const updates = {
        name: document.getElementById('editName').value,
        imageId: document.getElementById('editImageId').value,
        duration: parseInt(document.getElementById('editDuration').value),
        active: document.getElementById('editActive').checked,
        uploadedToRoblox: document.getElementById('editUploaded').checked
    };

    try {
        const response = await fetch(`${API_URL}/ads/${type}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates)
        });

        if (response.ok) {
            showAlert('Ad updated successfully!', 'success');
            bootstrap.Modal.getInstance(document.getElementById('editModal')).hide();
            loadAds();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Update failed', 'danger');
        }
    } catch (error) {
        console.error('Update error:', error);
        showAlert('Update failed', 'danger');
    }
}

// Delete ad
async function deleteAd() {
    if (!confirm('Are you sure you want to delete this ad? This will also delete the image file.')) {
        return;
    }

    const type = document.getElementById('editType').value;
    const id = document.getElementById('editId').value;

    try {
        const response = await fetch(`${API_URL}/ads/${type}/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            showAlert('Ad deleted successfully!', 'success');
            bootstrap.Modal.getInstance(document.getElementById('editModal')).hide();
            loadAds();
        } else {
            const error = await response.json();
            showAlert(error.error || 'Delete failed', 'danger');
        }
    } catch (error) {
        console.error('Delete error:', error);
        showAlert('Delete failed', 'danger');
    }
}

// Sync database with filesystem
async function syncDatabase() {
    try {
        const response = await fetch(`${API_URL}/sync`, { method: 'POST' });
        const result = await response.json();

        if (response.ok) {
            showAlert(result.message, 'success');
            loadAds();
        } else {
            showAlert(result.error || 'Sync failed', 'danger');
        }
    } catch (error) {
        console.error('Sync error:', error);
        showAlert('Sync failed', 'danger');
    }
}

// Export to Lua
function exportLua() {
    window.open(`${API_URL}/export/lua`, '_blank');
}

// Upload to Roblox
async function uploadToRoblox() {
    const type = document.getElementById('editType').value;
    const id = document.getElementById('editId').value;
    const statusDiv = document.getElementById('uploadStatus');
    const uploadBtn = document.getElementById('uploadToRobloxBtn');

    // Show loading state
    statusDiv.className = 'alert alert-info';
    statusDiv.textContent = 'Uploading to Roblox... This may take a moment.';
    uploadBtn.disabled = true;
    uploadBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Uploading...';

    console.log(`📤 Starting upload to Roblox for ${type} ad #${id}`);

    try {
        const response = await fetch(`${API_URL}/upload-to-roblox/${type}/${id}`, {
            method: 'POST'
        });

        const result = await response.json();

        if (response.ok) {
            // Success
            console.log('✅ Upload successful!');
            console.log('Asset ID:', result.assetId);
            console.log('Full Response:', result);

            statusDiv.className = 'alert alert-success';
            statusDiv.textContent = `Successfully uploaded! Asset ID: ${result.assetId}`;

            // Update form fields
            document.getElementById('editImageId').value = result.assetId;
            document.getElementById('editUploaded').checked = true;

            showAlert('Successfully uploaded to Roblox!', 'success');

            // Auto-save the changes
            setTimeout(() => {
                saveEdit();
            }, 2000);
        } else {
            // Error
            console.error('❌ Upload failed!');
            console.error('Error:', result.error);
            console.error('Details:', result.details);

            statusDiv.className = 'alert alert-danger';
            statusDiv.textContent = `Upload failed: ${result.error || 'Unknown error'}`;

            if (result.details) {
                console.error('Full error response:', result.details);
            }

            showAlert(result.error || 'Upload to Roblox failed', 'danger');
        }
    } catch (error) {
        console.error('❌ Network error during upload:', error);
        statusDiv.className = 'alert alert-danger';
        statusDiv.textContent = 'Upload failed: Network error';
        showAlert('Upload to Roblox failed', 'danger');
    } finally {
        // Reset button
        uploadBtn.disabled = false;
        uploadBtn.innerHTML = '<i class="bi bi-cloud-upload"></i> Upload to Roblox';
    }
}

// Copy Asset ID to clipboard
async function copyAssetId(assetId) {
    try {
        await navigator.clipboard.writeText(assetId);
        showAlert(`Copied: ${assetId}`, 'success');
    } catch (error) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = assetId;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();

        try {
            document.execCommand('copy');
            showAlert(`Copied: ${assetId}`, 'success');
        } catch (err) {
            showAlert('Failed to copy Asset ID', 'danger');
            console.error('Copy error:', err);
        }

        document.body.removeChild(textArea);
    }
}

// Preview Roblox Asset
function previewRobloxAsset() {
    const assetIdInput = document.getElementById('editImageId').value;
    const previewDiv = document.getElementById('robloxAssetPreview');
    const previewImg = document.getElementById('robloxAssetImage');
    const urlDisplay = document.getElementById('robloxAssetUrl');

    if (!assetIdInput || assetIdInput.trim() === '') {
        showAlert('Please enter a Roblox Asset ID first', 'warning');
        return;
    }

    // Extract numeric ID from various formats
    let assetId = assetIdInput.trim();

    // Remove "rbxassetid://" prefix if present
    if (assetId.startsWith('rbxassetid://')) {
        assetId = assetId.replace('rbxassetid://', '');
    }

    // Remove any non-numeric characters
    assetId = assetId.replace(/\D/g, '');

    if (!assetId || assetId === '') {
        showAlert('Invalid Asset ID format', 'danger');
        return;
    }

    console.log('Preview Roblox Asset:', assetId);

    // Show loading state
    previewDiv.className = 'mt-2';
    previewImg.src = '';
    urlDisplay.textContent = 'Loading thumbnail from Roblox...';

    // Use server-side proxy to avoid CORS issues
    const thumbnailUrl = `${API_URL}/thumbnail/${assetId}`;

    // Fetch thumbnail metadata
    fetch(thumbnailUrl)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            console.log('Thumbnail API response:', data);

            if (data.data && data.data.length > 0) {
                const thumbnail = data.data[0];

                if (thumbnail.state === 'Completed' && thumbnail.imageUrl) {
                    // Load the thumbnail image
                    previewImg.src = thumbnail.imageUrl;
                    urlDisplay.innerHTML = `
                        <strong>Asset ID:</strong> ${assetId}<br>
                        <strong>State:</strong> ${thumbnail.state}<br>
                        <small class="text-muted">Thumbnail URL: ${thumbnail.imageUrl}</small>
                    `;
                    showAlert('Asset preview loaded successfully', 'success');
                } else if (thumbnail.state === 'Pending' || thumbnail.state === 'InReview') {
                    previewImg.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="200"%3E%3Crect fill="%23fff3cd" width="400" height="200"/%3E%3Ctext x="50%25" y="50%25" font-size="16" text-anchor="middle" dy=".3em" fill="%23856404"%3EThumbnail Pending%3C/text%3E%3C/svg%3E';
                    urlDisplay.textContent = `Asset is ${thumbnail.state}. Thumbnail will be available soon.`;
                    showAlert(`Asset thumbnail is ${thumbnail.state}. Try again in a few moments.`, 'warning');
                } else {
                    previewImg.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="200"%3E%3Crect fill="%23f8d7da" width="400" height="200"/%3E%3Ctext x="50%25" y="50%25" font-size="16" text-anchor="middle" dy=".3em" fill="%23721c24"%3EThumbnail Error%3C/text%3E%3C/svg%3E';
                    urlDisplay.textContent = `Asset State: ${thumbnail.state}`;
                    showAlert('Thumbnail not available. Asset may be private or processing.', 'warning');
                }
            } else {
                throw new Error('No thumbnail data returned');
            }
        })
        .catch(error => {
            console.error('Thumbnail fetch error:', error);
            previewImg.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="200"%3E%3Crect fill="%23f8d7da" width="400" height="200"/%3E%3Ctext x="50%25" y="50%25" font-size="16" text-anchor="middle" dy=".3em" fill="%23721c24"%3EFailed to load%3C/text%3E%3C/svg%3E';
            urlDisplay.textContent = `Failed to load asset thumbnail. Check if Asset ID ${assetId} is valid.`;
            showAlert('Failed to load asset thumbnail. It may be private or invalid.', 'danger');
        });
}

// Show alert message
function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3`;
    alertDiv.style.zIndex = '9999';
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

    document.body.appendChild(alertDiv);

    setTimeout(() => {
        alertDiv.remove();
    }, 5000);
}
