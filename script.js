const SUPABASE_URL = 'https://kykbsaubbssotcnltkya.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt5a2JzYXViYnNzb3Rjbmx0a3lhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4MDU4MTgsImV4cCI6MjEwMjM4MTgxOH0.hVRW2xNAlyDIo1haFsegZZMrlJ9EMVI3OUqx_5-zZz4';

const ADMIN_EMAIL = "Ayneantony4159@gmail.com";
const ADMIN_PASSWORD = "ayneantony";

let supabaseClient;
let isAdminLoggedIn = false;

window.addEventListener('DOMContentLoaded', () => {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    document.getElementById('btn-pool').addEventListener('click', () => {
        showView('pool-view');
        document.getElementById('pool-photo').click();
    });

    document.getElementById('btn-guest').addEventListener('click', () => {
        showView('guest-view');
    });

    document.getElementById('btn-admin').addEventListener('click', () => {
        if (isAdminLoggedIn) {
            showView('admin-view');
        } else {
            showView('admin-login-view');
        }
    });
});

function showToast(message, isError = false) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${isError ? 'error' : ''}`;
    toast.innerText = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function openImageModal(src) {
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('modal-img');
    modalImg.src = src;
    modal.classList.remove('hidden');
}

function closeImageModal() {
    document.getElementById('image-modal').classList.add('hidden');
}

function showView(id) {
    document.querySelectorAll('.card').forEach(c => c.classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');
    if (id === 'admin-view') fetchAdminData();
}

function previewImage(input, previewId) {
    const preview = document.getElementById(previewId);
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            preview.src = e.target.result;
            preview.classList.remove('hidden');
        };
        reader.readAsDataURL(input.files[0]);
    }
}

document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('admin-email').value.trim();
    const password = document.getElementById('admin-password').value;

    if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASSWORD) {
        isAdminLoggedIn = true;
        document.getElementById('login-form').reset();
        showView('admin-view');
        showToast('Welcome back, Admin!');
    } else {
        showToast('Invalid email or password.', true);
    }
});

function logoutAdmin() {
    isAdminLoggedIn = false;
    showView('home-view');
    showToast('Logged out successfully.');
}

// Canvas-based client-side image compression
function compressImage(file, maxWidth = 1200, quality = 0.7) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;

                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }

                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
            };
        };
    });
}

// Upload file to Supabase with compression
async function uploadFile(file, path) {
    const compressedBlob = await compressImage(file, 1200, 0.7);
    const filePath = `${path}/${Date.now()}_compressed.jpg`;
    
    const { error } = await supabaseClient.storage.from('uploads').upload(filePath, compressedBlob, {
        contentType: 'image/jpeg'
    });

    if (error) { 
        showToast('Upload Error: ' + error.message, true); 
        return null; 
    }
    
    const { data } = supabaseClient.storage.from('uploads').getPublicUrl(filePath);
    return data.publicUrl;
}

document.getElementById('pool-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('pool-submit-btn');
    btn.innerText = 'Uploading...';
    btn.disabled = true;

    const file = document.getElementById('pool-photo').files[0];
    const photoUrl = await uploadFile(file, 'pool');
    
    if (photoUrl) {
        const { error } = await supabaseClient.from('pool_logs').insert([{ photo_url: photoUrl }]);
        if (error) {
            showToast('Database Error: ' + error.message, true);
        } else {
            showToast('Pool test logged successfully!');
            e.target.reset();
            document.getElementById('pool-preview-img').classList.add('hidden');
            showView('home-view');
        }
    }
    btn.innerText = 'Upload Entry';
    btn.disabled = false;
});

document.getElementById('guest-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('guest-submit-btn');
    btn.innerText = 'Uploading...';
    btn.disabled = true;

    const file = document.getElementById('guest-id').files[0];
    const idUrl = await uploadFile(file, 'guest-ids');

    if (idUrl) {
        const { error } = await supabaseClient.from('guest_logs').insert([{
            full_name: document.getElementById('guest-name').value.trim(),
            phone: document.getElementById('guest-phone').value.trim(),
            guest_count: document.getElementById('guest-count').value,
            id_photo_url: idUrl
        }]);

        if (error) {
            showToast('Database Error: ' + error.message, true);
        } else {
            showToast('Guest check-in complete!');
            e.target.reset();
            document.getElementById('guest-preview-img').classList.add('hidden');
            showView('home-view');
        }
    }
    btn.innerText = 'Submit Check-In';
    btn.disabled = false;
});

// Convert image URL to Base64 for embedding in standalone report
async function getBase64Image(url) {
    try {
        const response = await fetch(url);
        const blob = await response.blob();
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = () => resolve(url);
            reader.readAsDataURL(blob);
        });
    } catch (e) {
        return url;
    }
}

// Generate & Download Single-File HTML Report with Embedded Photos
async function downloadGuestReport() {
    showToast('Generating report with photos...');
    
    let { data: guestData, error } = await supabaseClient
        .from('guest_logs')
        .select('*')
        .order('created_at', { ascending: false });

    if (error || !guestData || guestData.length === 0) {
        showToast('No guest records available to export.', true);
        return;
    }

    let reportHTML = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Halom Casa - Guest Records</title>
        <style>
            body { font-family: sans-serif; padding: 20px; background: #f8fafc; color: #0f172a; }
            h1 { text-align: center; margin-bottom: 20px; }
            .record-card { background: white; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; margin-bottom: 16px; max-width: 500px; margin-left: auto; margin-right: auto; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
            .record-card strong { font-size: 1.1rem; }
            .record-card p { margin: 6px 0; color: #475569; }
            .record-card img { width: 100%; max-height: 300px; object-fit: cover; border-radius: 8px; margin-top: 10px; border: 1px solid #e2e8f0; }
        </style>
    </head>
    <body>
        <h1>Halom Casa - Guest Check-In Backup</h1>
    `;

    for (const item of guestData) {
        let imageSrc = item.id_photo_url;
        if (imageSrc) {
            imageSrc = await getBase64Image(imageSrc);
        }

        reportHTML += `
            <div class="record-card">
                <strong>${item.full_name || 'N/A'}</strong> (${item.guest_count || 1} Guest${(item.guest_count || 1) > 1 ? 's' : ''})
                <p>📞 Phone: ${item.phone || 'N/A'}</p>
                <p>📅 Date: ${new Date(item.created_at).toLocaleString()}</p>
                ${imageSrc ? `<img src="${imageSrc}" alt="ID Photo" />` : '<p>No Photo Attached</p>'}
            </div>
        `;
    }

    reportHTML += `</body></html>`;

    const blob = new Blob([reportHTML], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Halom_Casa_Guest_Report_${new Date().toISOString().split('T')[0]}.html`);
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 100);

    showToast('Report downloaded successfully!');
}

// Log Deletion Animations & Operations
async function animateAndDeleteLogs(containerId, deleteAction) {
    const logItems = document.querySelectorAll(`#${containerId} .log-item`);
    
    if (logItems.length === 0) {
        showToast('No records available to clear.');
        return;
    }

    logItems.forEach(item => item.classList.add('deleting'));

    setTimeout(async () => {
        await deleteAction();
    }, 400);
}

// 1. Delete TODAY'S Guest Logs
async function deleteTodayGuestLogs() {
    const today = new Date().toISOString().split('T')[0];
    if (confirm("Delete ALL guest details submitted TODAY?")) {
        await animateAndDeleteLogs('admin-guest-list', async () => {
            const { error } = await supabaseClient
                .from('guest_logs')
                .delete()
                .gte('created_at', `${today}T00:00:00.000Z`)
                .lte('created_at', `${today}T23:59:59.999Z`);

            if (error) {
                showToast('Delete Error: ' + error.message, true);
            } else {
                showToast("Today's guest logs cleared!");
                fetchAdminData();
            }
        });
    }
}

// 2. Delete PAST Guest Logs (Before Today)
async function deleteAllGuestLogs() {
    const today = new Date().toISOString().split('T')[0];
    if (confirm("Delete all guest details submitted BEFORE today?")) {
        await animateAndDeleteLogs('admin-guest-list', async () => {
            const { error } = await supabaseClient
                .from('guest_logs')
                .delete()
                .lt('created_at', `${today}T00:00:00.000Z`);

            if (error) {
                showToast('Delete Error: ' + error.message, true);
            } else {
                showToast("Past guest logs cleared!");
                fetchAdminData();
            }
        });
    }
}

// 3. Delete TODAY'S Pool Logs
async function deleteTodayPoolLogs() {
    const today = new Date().toISOString().split('T')[0];
    if (confirm("Delete ALL pool test results submitted TODAY?")) {
        await animateAndDeleteLogs('admin-pool-list', async () => {
            const { error } = await supabaseClient
                .from('pool_logs')
                .delete()
                .gte('created_at', `${today}T00:00:00.000Z`)
                .lte('created_at', `${today}T23:59:59.999Z`);

            if (error) {
                showToast('Delete Error: ' + error.message, true);
            } else {
                showToast("Today's pool logs cleared!");
                fetchAdminData();
            }
        });
    }
}

// 4. Delete PAST Pool Logs (Before Today)
async function deleteAllPoolLogs() {
    const today = new Date().toISOString().split('T')[0];
    if (confirm("Delete all pool test results submitted BEFORE today?")) {
        await animateAndDeleteLogs('admin-pool-list', async () => {
            const { error } = await supabaseClient
                .from('pool_logs')
                .delete()
                .lt('created_at', `${today}T00:00:00.000Z`);

            if (error) {
                showToast('Delete Error: ' + error.message, true);
            } else {
                showToast("Past pool logs cleared!");
                fetchAdminData();
            }
        });
    }
}

async function fetchAdminData() {
    const filterDate = document.getElementById('admin-date-filter').value;
    
    let { data: poolData } = await supabaseClient.from('pool_logs').select('*').order('created_at', { ascending: false });
    let { data: guestData } = await supabaseClient.from('guest_logs').select('*').order('created_at', { ascending: false });

    if (filterDate) {
        if (poolData) poolData = poolData.filter(item => item.created_at.startsWith(filterDate));
        if (guestData) guestData = guestData.filter(item => item.created_at.startsWith(filterDate));
    }

    const poolDiv = document.getElementById('admin-pool-list');
    poolDiv.innerHTML = (poolData && poolData.length) ? '' : '<p style="color:#64748b;">No records found.</p>';
    if (poolData) {
        poolData.forEach(item => {
            poolDiv.innerHTML += `
                <div class="log-item">
                    <small style="color:#64748b;">📅 ${new Date(item.created_at).toLocaleString()}</small><br>
                    <img src="${item.photo_url}" alt="Pool Test" onclick="openImageModal('${item.photo_url}')" />
                </div>`;
        });
    }

    const guestDiv = document.getElementById('admin-guest-list');
    guestDiv.innerHTML = (guestData && guestData.length) ? '' : '<p style="color:#64748b;">No records found.</p>';
    if (guestData) {
        guestData.forEach(item => {
            guestDiv.innerHTML += `
                <div class="log-item">
                    <strong>${item.full_name || 'N/A'}</strong> (${item.guest_count || 1} Guest${item.guest_count > 1 ? 's' : ''})<br>
                    <small style="color:#64748b;">📞 ${item.phone || 'N/A'} | 📅 ${new Date(item.created_at).toLocaleString()}</small><br>
                    <img src="${item.id_photo_url}" alt="Guest ID" onclick="openImageModal('${item.id_photo_url}')" />
                </div>`;
        });
    }
}
