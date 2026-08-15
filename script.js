const SUPABASE_URL = 'https://kykbsaubbssotcnltkya.supabase.co';
const SUPABASE_KEY = 'Sb_publishable_N8qfdxd3lZe3Ap2mpmN_WQ_hR4YLNV_';

let supabaseClient;

// Initialize Supabase safely once page loads
window.addEventListener('DOMContentLoaded', () => {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    // Attach click listeners to main buttons
    document.getElementById('btn-pool').addEventListener('click', () => showView('pool-view'));
    document.getElementById('btn-guest').addEventListener('click', () => showView('guest-view'));
    document.getElementById('btn-admin').addEventListener('click', () => showView('admin-view'));
});

// View switching function
function showView(id) {
    document.querySelectorAll('.card').forEach(c => c.classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');
    if (id === 'admin-view') fetchAdminData();
}

// Upload file to Supabase Cloud Storage
async function uploadFile(file, path) {
    const filePath = `${path}/${Date.now()}_${file.name}`;
    const { error } = await supabaseClient.storage.from('uploads').upload(filePath, file);
    if (error) { 
        alert('Upload Failed: ' + error.message); 
        return null; 
    }
    
    const { data } = supabaseClient.storage.from('uploads').getPublicUrl(filePath);
    return data.publicUrl;
}

// Handle Option 1 Form
document.getElementById('pool-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = document.getElementById('pool-photo').files[0];
    const photoUrl = await uploadFile(file, 'pool');
    
    if (photoUrl) {
        const { error } = await supabaseClient.from('pool_logs').insert([{ photo_url: photoUrl }]);
        if (error) {
            alert('Database save error: ' + error.message);
        } else {
            alert('Pool test photo uploaded successfully!');
            e.target.reset();
            showView('home-view');
        }
    }
});

// Handle Option 2 Form
document.getElementById('guest-form').addEventListener('submit', async (e) => {
    e.preventDefault();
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
            alert('Guest details uploaded successfully!');
            e.target.reset();
            showView('home-view');
        }
    }
});

// Fetch Data for Admin Dashboard
async function fetchAdminData() {
    const filterDate = document.getElementById('admin-date-filter').value;
    
    let { data: poolData } = await supabaseClient.from('pool_logs').select('*').order('created_at', { ascending: false });
    let { data: guestData } = await supabaseClient.from('guest_logs').select('*').order('created_at', { ascending: false });

    if (filterDate) {
        if (poolData) poolData = poolData.filter(item => item.created_at.startsWith(filterDate));
        if (guestData) guestData = guestData.filter(item => item.created_at.startsWith(filterDate));
    }

    const poolDiv = document.getElementById('admin-pool-list');
    poolDiv.innerHTML = (poolData && poolData.length) ? '' : '<p>No pool records found.</p>';
    if (poolData) {
        poolData.forEach(item => {
            poolDiv.innerHTML += `
                <div class="log-item">
                    <small>${new Date(item.created_at).toLocaleString()}</small><br>
                    <img src="${item.photo_url}" alt="Pool Test Log" />
                </div>`;
        });
    }

    const guestDiv = document.getElementById('admin-guest-list');
    guestDiv.innerHTML = (guestData && guestData.length) ? '' : '<p>No guest records found.</p>';
    if (guestData) {
        guestData.forEach(item => {
            guestDiv.innerHTML += `
                <div class="log-item">
                    <strong>Name:</strong> ${item.full_name}<br>
                    <strong>Phone:</strong> ${item.phone}<br>
                    <strong>Guests:</strong> ${item.guest_count}<br>
                    <small>${new Date(item.created_at).toLocaleString()}</small><br>
                    <img src="${item.id_photo_url}" alt="Guest ID Proof" />
                </div>`;
        });
    }
}
