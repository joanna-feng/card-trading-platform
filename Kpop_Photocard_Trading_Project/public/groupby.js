/*
 * groupby.js
 * Handles frontend functionality for aggregation query (GROUP BY)
 * e.g., displaying number of cards owned per user.
 */

// Use the same handleFetch function from scripts.js to maintain consistency
async function handleFetch(response) {
    let result;
    try {
        result = await response.json();
    } catch (err) {
        return { success: false, message: "Invalid server response." };
    }

    return {
        success: result.success ?? response.ok,
        message: result.message || "Operation failed.",
        data: result.data || []
    };
}

// ------------------------------------------------------
// Clear container
function clearTable(containerId) {
    const container = document.getElementById(containerId);
    if (container) container.innerHTML = '';
}

// ------------------------------------------------------
// Create a table (same style as script.js)
function createTable(columns, rows, title, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Title
    const h3 = document.createElement('h3');
    h3.textContent = title;
    container.appendChild(h3);

    // Table
    const table = document.createElement('table');
    table.style.borderCollapse = 'collapse';
    table.style.marginBottom = '20px';

    // Header
    const thead = table.createTHead();
    const headRow = thead.insertRow();
    columns.forEach(col => {
        const th = document.createElement('th');
        th.textContent = col.name;
        th.style.border = '1px solid #000';
        th.style.padding = '8px';
        th.style.backgroundColor = '#f2f2f2';
        headRow.appendChild(th);
    });

    // Rows
    const tbody = table.createTBody();
    rows.forEach(row => {
        const tr = tbody.insertRow();
        columns.forEach((col, i) => {
            const td = tr.insertCell();
            td.textContent = row[i];
            td.style.border = '1px solid #000';
            td.style.padding = '8px';
        });
    });

    container.appendChild(table);
}

// ------------------------------------------------------
// Fetch & Display Aggregation Result (Cards owned per user)
// ------------------------------------------------------
// Fetch & Display Aggregation Result (Cards owned per user)
async function fetchAndDisplayUserCardCount() {
    const containerId = 'userCardCountContainer';
    clearTable(containerId);

    try {
        const response = await fetch('/user-card-count');
        const result = await handleFetch(response);

        if (result.success) {
            const columns = [
                { name: 'User ID' },
                { name: 'Username' },
                { name: 'Number of Cards' }
            ];
            createTable(columns, result.data, 'User Card Count', containerId);
            
            // Display success message on the webpage
            const container = document.getElementById(containerId);
            if (container) {
                const successMsg = document.createElement('div');
                successMsg.textContent = result.message;
                successMsg.style.color = 'green';
                successMsg.style.padding = '10px';
                successMsg.style.marginBottom = '10px';
                container.prepend(successMsg); // Add message before the table
            }
        } else {
            // Display the backend error message
            const container = document.getElementById(containerId);
            if (container) {
                container.innerHTML = `<div class="error-message" style="color: red; padding: 10px;">${result.message}</div>`;
            }
        }

    } catch (err) {
        console.error('Error fetching user card count:', err);
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = '<div style="color: red;">Network error fetching user card count.</div>';
        }
    }
}

// ------------------------------------------------------
// Bind button event
window.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('btnUserCardCount');
    if (btn) {
        btn.addEventListener('click', fetchAndDisplayUserCardCount);
    }
});
