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
    } else {
        alert('Invalid credentials. Please check your email and password.');
    }
});

function logoutAdmin() {
    isAdminLoggedIn = false;
    showView('home-view');
}

async function uploadFile(file, path) {
    const filePath = `${path}/${Date.now()}_${file.name}`;
    const { error } = await supabaseClient.storage.from('uploads').upload(filePath, file);
    if (error) { 
        alert('Upload Error: ' + error.message); 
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
            alert('Database Error: ' + error.message);
        } else {
            alert('Pool test logged successfully!');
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
            alert('Database Error: ' + error.message);
        } else {
            alert('Guest details logged successfully!');
            e.target.reset();
            document.getElementById('guest-preview-img').classList.add('hidden');
            showView('home-view');
        }
    }
    btn.innerText = 'Submit Check-In';
    btn.disabled = false;
});

// Helper for log deletion animation
async function animateAndDeleteLogs(containerId, deleteAction) {
    const logItems = document.querySelectorAll(`#${containerId} .log-item`);
    
    if (logItems.length === 0) {
        alert("No past records to clear.");
        return;
    }

    logItems.forEach(item => item.classList.add('deleting'));

    setTimeout(async () => {
        await deleteAction();
    }, 400);
}

async function deleteAllPoolLogs() {
    const today = new Date().toISOString().split('T')[0];
    if (confirm("Delete all pool test results before today?")) {
        await animateAndDeleteLogs('admin-pool-list', async () => {
            const { error } = await supabaseClient
                .from('pool_logs')
                .delete()
                .lt('created_at', `${today}T00:00:00.000Z`);

            if (error) {
                alert('Delete Error: ' + error.message);
            } else {
                fetchAdminData();
            }
        });
    }
}

async function deleteAllGuestLogs() {
    const today = new Date().toISOString().split('T')[0];
    if (confirm("Delete all guest details before today?")) {
        await animateAndDeleteLogs('admin-guest-list', async () => {
            const { error } = await supabaseClient
                .from('guest_logs')
                .delete()
                .lt('created_at', `${today}T00:00:00.000Z`);

            if (error) {
                alert('Delete Error: ' + error.message);
            } else {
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
                    <img src="${item.photo_url}" alt="Pool Test" />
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
                    <img src="${item.id_photo_url}" alt="Guest ID" />
                </div>`;
        });
    }
}
