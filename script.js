// Customer Address Book - jQuery Logic
$(document).ready(function() {
    const STORAGE_KEY = 'customers';
    let customers = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    
    // Migrate legacy data to add timestamps
    customers.forEach(customer => {
        if (!customer.addedAt) {
            customer.addedAt = new Date().toISOString();
        }
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
    
    let editingId = null;
    let sortBy = 'id';
    let sortDir = 'asc';

    function formatDate(isoString) {
        if (!isoString) return 'N/A';
        return new Date(isoString).toLocaleDateString('en-US', { 
            year: 'numeric', month: 'short', day: 'numeric', 
            hour: '2-digit', minute: '2-digit' 
        });
    }

    function sortCustomers(items, by, direction) {
        return [...items].sort((a, b) => {
            let aVal, bVal;
            if (by === 'name' || by === 'address') {
                aVal = (a[by] || '').toLowerCase();
                bVal = (b[by] || '').toLowerCase();
            } else if (by === 'addedAt') {
                aVal = a[by] || '';
                bVal = b[by] || '';
                if (!aVal) return 1;
                if (!bVal) return -1;
                aVal = new Date(aVal).getTime();
                bVal = new Date(bVal).getTime();
            } else {
                aVal = a[by] || 0;
                bVal = b[by] || 0;
            }
            if (aVal < bVal) return direction === 'asc' ? -1 : 1;
            if (aVal > bVal) return direction === 'asc' ? 1 : -1;
            return 0;
        });
    }

    // Load and render customers
    function renderCustomers(filteredCustomersParam) {
        const filteredCustomers = filteredCustomersParam || customers;
        const sortedCustomers = sortCustomers(filteredCustomers, sortBy, sortDir);
        
        const tbody = $('#customersBody');
        tbody.empty();
        const noResults = $('#noResults');
        
        if (sortedCustomers.length === 0) {
            noResults.show();
            return;
        }
        noResults.hide();
        
        sortedCustomers.forEach(customer => {
            const row = `
                <tr>
                    <td>${customer.id}</td>
                    <td>${customer.name}</td>
                    <td>${customer.email}</td>
                    <td>${customer.address}</td>
                    <td>${customer.mobile}</td>
                    <td>${formatDate(customer.addedAt)}</td>
                    <td>
                        <button class="btn btn-edit" onclick="editCustomer(${customer.id})">Edit</button>
                        <button class="btn btn-delete" onclick="deleteCustomer(${customer.id})">Delete</button>
                    </td>
                </tr>
            `;
            tbody.append(row);
        });
    }

    // Add or Update customer
    $('#customerForm').submit(function(e) {
        e.preventDefault();
        
        const idStr = $('#id').val().trim();
        const id = parseInt(idStr);
        const name = $('#name').val().trim();
        const email = $('#email').val().trim();
        const address = $('#address').val().trim();
        const mobile = $('#mobile').val().trim();
        
        // Field empty check with visual
        if (!idStr || !name || !email || !address || !mobile) {
            alert('All fields required.');
            $('#id, #name, #email, #address, #mobile').filter(function() { return !$(this).val().trim(); }).addClass('error');
            return;
        }
        const validDomains = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'xyz.com'];
        const domain = email.split('@').pop();
        if (!validDomains.includes(domain)) {
            alert('Email must end with @gmail.com, @hotmail.com, @outlook.com, @yahoo.com, or @xyz.com');
            return;
        }
        if (!/^\d{10}$/.test(mobile.replace(/[^0-9]/g, ''))) {
            alert('Mobile must be 10 digits.');
            return;
        }
        
        const existingIndex = customers.findIndex(c => c.id === id);
        if (existingIndex !== -1) {
            if (editingId !== id && !confirm(`ID ${id} exists. Replace (update) existing customer?`)) {
                return;
            }
            // Update existing
            customers[existingIndex] = { id, name, email, address, mobile, addedAt: customers[existingIndex].addedAt, updatedAt: new Date().toISOString() };
            editingId = null;
            $('#submitBtn').text('Add Customer');
            $('#cancelEdit').hide();
        } else if (editingId === null) {
            // Add new
            const customer = { id, name, email, address, mobile, addedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
            customers.push(customer);
        } else {
            // Update editing (assume ID not changed or validated)
            const index = customers.findIndex(c => c.id === editingId);
            customers[index] = { id, name, email, address, mobile, addedAt: customers[index].addedAt, updatedAt: new Date().toISOString() };
            editingId = null;
            $('#submitBtn').text('Add Customer');
            $('#cancelEdit').hide();
        }
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
        $('#customerForm')[0].reset();
        renderCustomers();
    });

    // Edit customer
    window.editCustomer = function(id) {
        const customer = customers.find(c => c.id === id);
        if (customer) {
            editingId = id;
            $('#id').val(customer.id);
            $('#name').val(customer.name);
            $('#email').val(customer.email);
            $('#address').val(customer.address);
            $('#mobile').val(customer.mobile);
            $('#submitBtn').text('Update Customer');
            $('#cancelEdit').show();
        }
    };

    // Delete customer
    window.deleteCustomer = function(id) {
        if (confirm('Delete this customer?')) {
            customers = customers.filter(c => c.id !== id);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
            renderCustomers();
        }
    };

    // Cancel edit
    $('#cancelEdit').click(function() {
        editingId = null;
        $('#customerForm')[0].reset();
        $('#submitBtn').text('Add Customer');
        $('#cancelEdit').hide();
    });

    // Real-time input restrictions and validation
    // Name: alphabets, spaces, .
    $('#name').on('input', function() {
        const val = $(this).val().replace(/[^a-zA-Z. ]/g, '');
        $(this).val(val);
        $(this).toggleClass('error', val.trim() === '');
    });

    // Mobile: only numbers
    $('#mobile').on('input', function() {
        const val = $(this).val().replace(/[^0-9]/g, '');
        $(this).val(val);
        $(this).removeClass('error');
        $(this).toggleClass('valid-mobile', val.length === 10);
    });

    // ID: numbers only
    $('#id').on('input', function() {
        const val = $(this).val().replace(/[^0-9]/g, '');
        $(this).val(val);
        $(this).toggleClass('error', val === '');
    });

    // Email: specific domains only
    $('#email').on('input', function() {
        const val = $(this).val().trim();
        $(this).removeClass('error');
        if (val) {
            const validDomains = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'xyz.com'];
            const domainMatch = val.split('@').pop();
            if (validDomains.includes(domainMatch)) {
                $(this).addClass('valid-mobile');
            } else {
                $(this).removeClass('valid-mobile');
            }
        }
    });

    // Address: all chars allowed
    $('#address').on('input', function() {
        $(this).removeClass('error');
    });

    // Clear error on any input
    $('#customerForm input').on('input', function() {
        $(this).removeClass('error');
    });

    // Search
    $('#searchInput').on('input', function() {
        const query = $(this).val().toLowerCase();
        const filtered = customers.filter(c => 
            c.name.toLowerCase().includes(query) || 
            c.email.toLowerCase().includes(query)
        );
        renderCustomers(filtered);
    });

    // Sorting function
    window.sortTable = function(by) {
        if (sortBy === by) {
            sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        } else {
            sortBy = by;
            sortDir = 'asc';
        }
        renderCustomers();
    };

// Export Data (Encrypted)
const ENCRYPT_KEY = 'addressbook-key-2024';  // Fixed key for simplicity

window.exportData = function() {
    if (customers.length === 0) {
        alert('No data to export.');
        return;
    }
    const dataStr = JSON.stringify(customers);
    const encrypted = CryptoJS.AES.encrypt(dataStr, ENCRYPT_KEY).toString();
    const blob = new Blob([encrypted], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'customers.enc.json';
    a.click();
    URL.revokeObjectURL(url);
};

// Import Data (Decrypt)
document.getElementById('importFile').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const encrypted = e.target.result;
            const decrypted = CryptoJS.AES.decrypt(encrypted, ENCRYPT_KEY);
            const dataStr = decrypted.toString(CryptoJS.enc.Utf8);
            if (!dataStr) throw new Error('Invalid file');
            const importedCustomers = JSON.parse(dataStr);
            if (confirm(`Import ${importedCustomers.length} customers? This will replace current data.`)) {
                customers = importedCustomers;
                localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
                renderCustomers();
                alert('Import successful!');
            }
        } catch (err) {
            alert('Import failed: Invalid or wrong file/key.');
        }
    };
    reader.readAsText(file);
});

// Event listeners for buttons
$('#exportBtn').click(exportData);

// Initial render
renderCustomers();
$('#cancelEdit').hide();
});

