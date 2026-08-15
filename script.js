const SUPABASE_URL = 'https://kykbsaubbssotcnltkya.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt5a2JzYXViYnNzb3Rjbmx0a3lhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODY4MDU4MTgsImV4cCI6MjEwMjM4MTgxOH0.hVRW2xNAlyDIo1haFsegZZMrlJ9EMVI3OUqx_5-zZz4';

let supabaseClient;

window.addEventListener('DOMContentLoaded', () => {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    document.getElementById('btn-pool').addEventListener('click', () => {
        showView('pool-view');
        document.getElementById('pool-photo').click();
    });

    document.getElementById('btn-guest').addEventListener('click', () => {
        showView('guest-view');
    });

    document.getElementById('btn-admin').addEventListener('click', async () => {
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (session) {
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

// Handle Admin Authentication Login
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('admin-email').value;
    const password = document.getElementById('admin-password').value;
    const btn = document.getElementById('login-submit-btn');

    btn.innerText = 'Authenticating...';
    btn.disabled = true;

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        alert('Login failed: ' + error.message);
    } else {
        document.getElementById('login-form').reset();
        showView('admin-view');
    }

    btn.innerText = 'Log In';
    btn.disabled = false;
});

// Logout Admin Session
async function logoutAdmin() {
    await supabaseClient.auth.signOut();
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
            alert('Database save error: ' + error.message);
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
    btn.innerText = 'Saving...';
    btn.disabled = true;

    const file = document.getElementById('guest-id').files[0];
    const idUrl = await uploadFile(file, 'guest-ids');

    if (idUrl) {
        const { error } = await supabaseClient.from('guest_logs').insert([{
            full_name: document.getElementById('guest-name').value,
            phone: document.getElementById('guest-phone').value,
            guest_count: document.getElementById('guest-count').value,
            id_photo_url: idUrl
        }]);

        if (error) {
            alert('Database save error: ' + error.message);
        } else {
            alert('Guest registered successfully!');
            e.target.reset();
            document.getElementById('guest-preview-img').classList.add('hidden');
            showView('home-view');
        }
    }
    btn.innerText = 'Submit Check-In';
    btn.disabled = false;
});

// Bulk delete pool test logs older than today
async function deleteAllPoolLogs() {
    const today = new Date().toISOString().split('T')[0];
    const userConfirmed = confirm("Are you sure you want to delete all past pool test results? Today's results will be kept.");
    
    if (userConfirmed) {
        const { error } = await supabaseClient
            .from('pool_logs')
            .delete()
            .lt('created_at', `${today}T00:00:00.000Z`);

        if (error) {
            alert('Failed to clear old pool tests: ' + error.message);
        } else {
            alert("Past pool test results deleted. Today's records were kept!");
            fetchAdminData();
        }
    }
}

// Bulk delete guest logs older than today
async function deleteAllGuestLogs() {
    const today = new Date().toISOString().split('T')[0];
    const userConfirmed = confirm("Are you sure you want to delete all past guest details? Today's guest details will be kept.");
    
    if (userConfirmed) {
        const { error } = await supabaseClient
            .from('guest_logs')
            .delete()
            .lt('created_at', `${today}T00:00:00.000Z`);

        if (error) {
            alert('Failed to clear old guest logs: ' + error.message);
        } else {
            alert("Past guest details deleted. Today's records were kept!");
            fetchAdminData();
        }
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
    poolDiv.innerHTML = (poolData && poolData.length) ? '' : '<p style="color:#64748b;">No pool records found.</p>';
    if (poolData) {
        poolData.forEach(item => {
            poolDiv.innerHTML += `
                <div class="log-item">
                    <small style="color:#64748b;">${new Date(item.created_at).toLocaleString()}</small><br>
                    <img src="${item.photo_url}" alt="Pool Test Log" />
                </div>`;
        });
    }

    const guestDiv = document.getElementById('admin-guest-list');
    guestDiv.innerHTML = (guestData && guestData.length) ? '' : '<p style="color:#64748b;">No guest records found.</p>';
    if (guestData) {
        guestData.forEach(item => {
            guestDiv.innerHTML += `
                <div class="log-item">
                    <strong>${item.full_name}</strong> (${item.guest_count} Guest${item.guest_count > 1 ? 's' : ''})<br>
                    <small style="color:#64748b;">📞 ${item.phone} | ${new Date(item.created_at).toLocaleString()}</small><br>
                    <img src="${item.id_photo_url}" alt="Guest ID Proof" />
                </div>`;
        });
    }
}
