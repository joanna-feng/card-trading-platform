/*
 * These functions below are for various webpage functionalities. 
 * Each function serves to process data on the frontend:
 *      - Before sending requests to the backend.
 *      - After receiving responses from the backend.
 * 
 * To tailor them to your specific needs,
 * adjust or expand these functions to match both your 
 *   backend endpoints 
 * and 
 *   HTML structure.
 * 
 */


// This function checks the database connection and updates its status on the frontend.
async function handleFetch(response) {
    let result;
    try {
        result = await response.json();
    } catch (err) {
        return { success: false, message: "Invalid server response." };
    }

    // Always return backend message
    return {
        success: result.success ?? response.ok,
        message: result.message || "Operation failed.",
        data: result.data || []
    };
}


async function checkDbConnection() {
    const statusElem = document.getElementById('dbStatus');
    const loadingGifElem = document.getElementById('loadingGif');

    const response = await fetch('/check-db-connection', {
        method: "GET"
    });

    // Hide the loading GIF once the response is received.
    loadingGifElem.style.display = 'none';
    // Display the statusElem's text in the placeholder.
    statusElem.style.display = 'inline';

    response.text()
        .then((text) => {
            statusElem.textContent = text;
        })
        .catch((error) => {
            statusElem.textContent = 'connection timed out';  // Adjust error handling if required.
        });
}

// Fetches data from the app table and displays it.
async function fetchAndDisplayUsers() {
    const tableElement = document.getElementById('appUserTable');
    const tableBody = tableElement.querySelector('tbody');

    try {
        const response = await fetch('/fetch-appuser');
        const result = await handleFetch(response);

        tableBody.innerHTML = '';
        const users = result.data || [];
        users.forEach(user => {
            const row = tableBody.insertRow();
            user.forEach((field, index) => {
                const cell = row.insertCell(index);
                cell.textContent = field;
            });
        });
    } catch (err) {
        console.error(err);
    }
}

// This function resets or initializes the app user table.
async function resetAppUserTable() {
    const msgElem = document.getElementById('resetResultMsg');
    try {
        const response = await fetch('/initiate-appuser', { method: 'POST' });
        const result = await handleFetch(response);

        msgElem.textContent = result.message || "Operation completed.";
        fetchTableData();
    } catch (err) {
        msgElem.textContent = "Error resetting AppUser table!";
        console.error(err);
    }
}


// 1. Inserts a new AppUser into the AppUser table
async function insertAppUser(event) {
    event.preventDefault();

    const userIDValue = document.getElementById('insertUserID').value;
    const usernameValue = document.getElementById('insertUsername').value;
    const emailValue = document.getElementById('insertEmail').value;
    const addressValue = document.getElementById('insertAddress').value;

    const messageElement = document.getElementById('insertAppUserMsg');

    try {
        const response = await fetch('/insert-appuser', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userID: userIDValue,
                username: usernameValue,
                email: emailValue,
                address: addressValue
            })
        });

        const result = await handleFetch(response);

        if (result.success) {
            messageElement.textContent = result.message;
            messageElement.style.color = "green";
            fetchAndDisplayUsers();
        } else {
            messageElement.textContent = result.message;
            messageElement.style.color = "red";
        }
    } catch (err) {
        messageElement.textContent = "Network error: Unable to connect to server";
        messageElement.style.color = "red";
        console.error(err);
    }
}


async function insertHasWishList(event) {
    event.preventDefault();
    const msg = document.getElementById("insertHasWishMsg");

    const payload = {
        userID: Number(document.getElementById("insertWishUserID").value),
        cardID: Number(document.getElementById("insertWishCardID").value),
        preferenceRanking: Number(document.getElementById("insertWishPrefRank").value)
    };

    try {
        const response = await fetch("/insertWishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const result = await handleFetch(response);
        msg.textContent = result.message;
        msg.style.color = result.success ? "green" : "red";

        if (result.success) fetchAndDisplayWishList();
    } catch (err) {
        msg.textContent = "Unknown error inserting wishlist.";
        msg.style.color = "red";
        console.error(err);
    }
}

async function fetchAndDisplayWishList() {
    const tableElement = document.getElementById('wishListTable');
    const tableBody = tableElement.querySelector('tbody');

    try {
        const response = await fetch('/fetch-haswishlist');
        const result = await handleFetch(response);

        tableBody.innerHTML = '';
        const rows = result.data || [];
        rows.forEach(row => {
            const tr = tableBody.insertRow();
            row.forEach((field, index) => {
                const td = tr.insertCell(index);
                td.textContent = field;
            });
        });
    } catch (err) {
        console.error(err);
    }
}




// 5. Perform projection on AppUser
// Clear the projection container
function clearTable(containerId) {
    const container = document.getElementById(containerId);
    if (container) container.innerHTML = '';
}

// Dynamically create a table for projected columns
function createTable(columns, rows, title, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Add a title
    const h3 = document.createElement('h3');
    h3.textContent = title;
    container.appendChild(h3);

    // Create table element
    const table = document.createElement('table');
    table.style.borderCollapse = 'collapse';
    table.style.marginBottom = '20px';

    // Create table header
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

    // Create table body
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

// Project selected columns from AppUser
async function projectAppUser() {
    clearTable('projectionTablesContainer');
    const msgElem = document.getElementById('projectMsg');

    const checkboxes = document.querySelectorAll('#appUserProjectionForm input[type="checkbox"]:checked');
    const columns = Array.from(checkboxes).map(cb => cb.name);

    if (columns.length === 0) {
        msgElem.textContent = 'Please select at least one column!';
        msgElem.style.color = "red";
        return;
    }

    try {
        const response = await fetch('/project-appuser', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ columns })
        });

        const result = await handleFetch(response);

        if (result.success) {
            msgElem.textContent = result.message;
            msgElem.style.color = "green";
            
            const metaData = columns.map(col => ({ name: col }));
            createTable(metaData, result.data, 'AppUser Projection', 'projectionTablesContainer');
        } else {
            msgElem.textContent = result.message;
            msgElem.style.color = "red";
        }

    } catch (err) {
        msgElem.textContent = 'Error fetching projected data. The table may be invalid.';
        msgElem.style.color = "red";
        console.error('Error fetching projected data:', err);
    }
}



// ---------------------------------------------------------------
// Initializes the webpage functionalities.
// Add or remove event listeners based on the desired functionalities.
window.onload = function () {
    checkDbConnection();
    fetchTableData();

    document.getElementById("resetAppUserTable")
        .addEventListener("click", resetAppUserTable);

    const insertAppUserForm = document.getElementById("insertAppUserForm");
    if (insertAppUserForm) {
        insertAppUserForm.addEventListener("submit", insertAppUser);
    }

    const insertHasWishForm = document.getElementById("insertHasWishForm");
    if (insertHasWishForm) insertHasWishForm.addEventListener("submit", insertHasWishList);
};


// General function to refresh the displayed table data. 
// You can invoke this after any table-modifying operation to keep consistency.
function fetchTableData() {
    fetchAndDisplayUsers();
    fetchAndDisplayWishList();
}


