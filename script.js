const SUPABASE_URL = 'https://kykbsaubbssotcnltkya.supabase.co';
const SUPABASE_KEY = 'Sb_publishable_N8qfdxd3lZe3Ap2mpmN_WQ_hR4YLNV_';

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
