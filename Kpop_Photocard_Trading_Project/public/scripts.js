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

    const tableSelect = document.getElementById('projectionTableSelect');
    const colsContainer = document.getElementById('projectionColumnsContainer');

    const tableName = tableSelect ? tableSelect.value : "";
    if (!tableName) {
        msgElem.textContent = 'Please choose a table.';
        msgElem.style.color = "red";
        return;
    }

    const checkboxes = colsContainer
        ? colsContainer.querySelectorAll('input[type="checkbox"]:checked')
        : [];

    const columns = Array.from(checkboxes).map(cb => cb.value);

    if (columns.length === 0) {
        msgElem.textContent = 'Please select at least one column!';
        msgElem.style.color = "red";
        return;
    }

    try {
        const response = await fetch('/project-appuser', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tableName, columns })
        });

        const result = await handleFetch(response);

        if (result.success) {
            msgElem.textContent = result.message;
            msgElem.style.color = "green";

            const metaData = columns.map(col => ({ name: col }));
            createTable(metaData, result.data, `${tableName} Projection`, 'projectionTablesContainer');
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



//update AppUser table
async function updateAppUser(event) {
    event.preventDefault();

    const userID = document.getElementById('updateUserID').value;
    const username = document.getElementById('updateUsername').value;
    const email = document.getElementById('updateEmail').value;
    const address = document.getElementById('updateAddress').value;

    const msg = document.getElementById('updateUserResultMsg');
    msg.textContent = '';   

    try {
        const response = await fetch('/update-user', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ userID, username, email, address })
        });

        const data = await response.json();

        if (data.success) {
            msg.textContent = "User updated successfully!";
        } else if (data.reason === 'NO_SUCH_USER') {
            msg.textContent = "Error: this UserID does not exist.";
        } else if (data.reason === 'EMAIL_TAKEN') {
            msg.textContent = "Error: this email is already used by another user.";
        } else {
            msg.textContent = data.message || "Error updating user.";
        }
    } catch (err) {
        console.error(err);
        msg.textContent = "Network or server error when updating user.";
    }
}

async function searchPosts(event) {
    event.preventDefault();

    const errorElem = document.getElementById("searchError");
    const tbody = document.querySelector("#postsTable tbody");

    errorElem.textContent = "";
    tbody.innerHTML = "";

    const rows = document.querySelectorAll(".cond-row");
    const conditions = [];

    rows.forEach((row, index) => {
        const attrSelect = row.querySelector(".attr");
        const valInput = row.querySelector(".val");

        const attr = attrSelect ? attrSelect.value : "";
        const value = valInput ? valInput.value.trim() : "";

        if (!attr && !value) {
            return;
        }

        if (!attr || !value) {
            errorElem.textContent =
                "Both attribute and value must be provided for a condition.";
            throw new Error("Incomplete condition input");
        }

        if (attr === "region" || attr === "status") {
            if (!/^[A-Za-z\s]+$/.test(value)) {
                errorElem.textContent =
                    "Region/Status should contain letters only.";
                throw new Error("Invalid region/status");
            }
        }

        if (attr === "postID" || attr === "offerCardID" || attr === "askCardID") {
            if (!/^\d+$/.test(value)) {
                errorElem.textContent = `${attr} must be an integer.`;
                throw new Error("Invalid integer");
            }
        }

        if (attr === "postDate") {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
                errorElem.textContent =
                    "Post Date must be in YYYY-MM-DD format.";
                throw new Error("Invalid date");
            }
        }

        let connector = null;
        if (index > 0) {
            const logicSelect = row.querySelector(".logic");
            connector = logicSelect ? logicSelect.value : "AND";
        }

        conditions.push({ connector, attr, value });
    });

    try {
        const response = await fetch("/search-posts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ conditions })
        });

        const data = await response.json();

        if (!data.success) {
            errorElem.textContent = data.error || "Search failed.";
            return;
        }

        data.rows.forEach((row) => {
            const tr = document.createElement("tr");
            const [postID, statusTxt, dateTime, userID, region, offer, ask] = row;

            const dateOnly =
                dateTime && typeof dateTime === "string"
                    ? dateTime.split("T")[0]
                    : "";

            [postID, statusTxt, dateOnly, userID, region, offer, ask].forEach((col) => {
                const td = document.createElement("td");
                td.textContent = col ?? "";
                tr.appendChild(td);
            });

            tbody.appendChild(tr);
        });
    } catch (err) {
        errorElem.textContent = "Search failed. Please try again later.";
    }
}

// helper
function addNewConditionRow() {
    const container = document.getElementById("extraConds");
    if (!container) return;

    // if (container.children.length >= 3) {
    //     return;
    // }

    const row = document.createElement("div");
    row.className = "cond-row";
    row.style.marginTop = "6px";

    row.innerHTML = `
        <select class="logic">
            <option value="AND">AND</option>
            <option value="OR">OR</option>
        </select>

        <select class="attr">
            <option value=""></option>
<option value="region">Region</option>
<option value="status">Status</option>
<option value="userID">User ID</option>
<option value="postDate">Post Date</option>
<option value="postID">Post ID</option>
<option value="offerCardID">Offer Photocard ID</option>
<option value="askCardID">Ask For Photocard ID</option>
        </select>

        <span>=</span>
        <input type="text" class="val">
    `;

    container.appendChild(row);
}

// Q9
async function loadRegionActivity() {
    const tableBody = document.querySelector('#regionActivityTable tbody');
    tableBody.innerHTML = '';

    const response = await fetch('/analytics/region-posts', { method: 'GET' });
    const data = await response.json();

    data.rows.forEach(row => {
        const [region, avgPosts] = row;   

        const tr = document.createElement('tr');

        const tdRegion = document.createElement('td');
        tdRegion.textContent = region;
        tr.appendChild(tdRegion);

        const tdAvg = document.createElement('td');
        tdAvg.textContent = avgPosts != null ? Number(avgPosts).toFixed(2) : '';
        tr.appendChild(tdAvg);

        tableBody.appendChild(tr);
    });
}

// Q10
async function loadTwiceCollectors() {
    const tableBody = document.querySelector('#twiceCollectorsTable tbody');
    tableBody.innerHTML = '';

    const response = await fetch('/analytics/twice-collectors', { method: 'GET' });
    const data = await response.json();

    data.rows.forEach(row => {
        const [userID, username] = row;   

        const tr = document.createElement('tr');

        const tdId = document.createElement('td');
        tdId.textContent = userID;
        tr.appendChild(tdId);

        const tdName = document.createElement('td');
        tdName.textContent = username;
        tr.appendChild(tdName);

        tableBody.appendChild(tr);
    });
}

// 3. DELETE
// Fetch the Photocard table
async function fetchAndDisplayPhotocards() {
    const tableBody = document.getElementById('photocardTable').querySelector('tbody');
    
    const response = await fetch('/photocards', {
        method: 'GET'
    });
    
    const responseData = await response.json();
    const photocards = responseData.data;

    tableBody.innerHTML = '';
    
    photocards.forEach(card => {
        const row = tableBody.insertRow();
        row.insertCell(0).textContent = card.CARDID;
        row.insertCell(1).textContent = card.ALBUM;
        
        const releaseDate = new Date(card.RELEASEDATE);
        const formattedDate = releaseDate.toISOString().split('T')[0];
        row.insertCell(2).textContent = formattedDate;

        const deleteCell = row.insertCell(3);
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'Delete';
        deleteBtn.onclick = () => deletePhotocardById(card.CARDID);
        deleteCell.appendChild(deleteBtn);
    });
}

async function deletePhotocardById(cardID) {
    if (!confirm(`Are you sure you want to delete photocard ${cardID}?`)) {
        return;
    }
    
    const response = await fetch('/delete-photocard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardID: cardID })
    });
    
    const responseData = await response.json();
    const messageElement = document.getElementById('deleteResultMsg');
    
    if (responseData.success) {
        messageElement.textContent = "Photocard deleted successfully!";
        fetchAndDisplayPhotocards();
    } else {
        messageElement.textContent = "Error deleting photocard!";
    }
}

// 6. JOIN
// JOIN all three kinds of kpopgroups then filter out some of them using WHERE values
async function fetchAndDisplayGroups() {
    const tableBody = document.getElementById('groupsTable').querySelector('tbody');
    const messageElement = document.getElementById('groupsResultMsg');
    
    // Get selected group types from checkboxes
    const selectedTypes = [];
    tableBody.innerHTML = '';
    
    if (document.getElementById('femaleCheckbox').checked) {
        selectedTypes.push('Female');
    }
    if (document.getElementById('maleCheckbox').checked) {
        selectedTypes.push('Male');
    }
    if (document.getElementById('mixedCheckbox').checked) {
        selectedTypes.push('Mixed');
    }
    
    // If nothing selected, show message
    if (selectedTypes.length === 0) {
        messageElement.textContent = "Please select at least one group type.";
        messageElement.style.color = 'orange';
        return;
    }
    
    const queryString = selectedTypes.join(',');
    
    try {
        const response = await fetch(`/groups/by-type?groupTypes=${queryString}`, {
            method: 'GET'
        });
        
        const responseData = await response.json();
        if (!responseData || !responseData.data) {
            console.error("Invalid response format:", responseData);
            messageElement.textContent = "Error: Invalid response from server.";
            messageElement.style.color = 'red';
            return;
        }

        const groups = responseData.data;

        if (!Array.isArray(groups)) {
            console.error("Expected array but got:", groups);
            messageElement.textContent = "Error: Invalid data format.";
            messageElement.style.color = 'red';
            return;
        }
        
        if (groups.length === 0) {
            messageElement.textContent = "No groups found for selected types.";
            messageElement.style.color = 'orange';
            return;
        }
        
        groups.forEach(group => {
            const row = tableBody.insertRow();
            row.insertCell(0).textContent = group.GROUPNAME;
            
            const debutDate = new Date(group.DEBUTDATE);
            const formattedDate = debutDate.toISOString().split('T')[0];
            row.insertCell(1).textContent = formattedDate;
            
            row.insertCell(2).textContent = group.GENERATION;
            row.insertCell(3).textContent = group.COMPANY;
            row.insertCell(4).textContent = group.GROUPTYPE;
        });
        
        messageElement.textContent = `Found ${groups.length} groups.`;
        messageElement.style.color = 'green';
    } catch (error) {
        console.error("Frontend error:", error);
        messageElement.textContent = "Network error: Unable to connect to server.";
        messageElement.style.color = 'red';
    }
}

// Show all groups
function showAllGroups() {
    document.getElementById('femaleCheckbox').checked = true;
    document.getElementById('maleCheckbox').checked = true;
    document.getElementById('mixedCheckbox').checked = true;
    fetchAndDisplayGroups();
}

// 8. Aggregation with HAVING
// Find the most active traders by filtering users based on their number of pending trades
async function fetchActiveTraders() {
    const minTradesInput = document.getElementById('minTrades').value;
    const tableBody = document.getElementById('activeTraderTable').querySelector('tbody');
    const messageElement = document.getElementById('activeTraderMsg');
    
    // add errors catching
    let minTrades = parseInt(minTradesInput);
    if (isNaN(minTrades) || minTrades < 1 || !Number.isInteger(Number(minTradesInput))) {
        messageElement.textContent = "Please enter a valid positive integer (minimum 1).";
        messageElement.style.color = 'red';
        tableBody.innerHTML = '';
        return;
    }

    const response = await fetch(`/users/active-traders?minTrades=${minTrades}`, {
        method: 'GET'
    });
    
    const responseData = await response.json();
    const traders = responseData.data;
    
    tableBody.innerHTML = '';
    
    // add more specific comments
    if (traders.length === 0) {
        messageElement.textContent = `No users found with ${minTrades} or more pending trades.`;
        messageElement.style.color = 'orange';
        return;
    }
    
    traders.forEach(trader => {
        const row = tableBody.insertRow();
        row.insertCell(0).textContent = trader.USERID;
        row.insertCell(1).textContent = trader.USERNAME;
        row.insertCell(2).textContent = trader.TRADE_COUNT;
    });
    
    // add more specific comments
    messageElement.textContent = `Found ${traders.length} active trader(s) with ${minTrades}+ pending trades.`;
    messageElement.style.color = 'green';
}

async function loadProjectionTables() {
    const tableSelect = document.getElementById('projectionTableSelect');
    if (!tableSelect) return;

    try {
        const response = await fetch('/schema/tables', { method: 'GET' });
        const result = await response.json();

        if (!result.success) {
            console.error(result.message || "Failed to load tables.");
            return;
        }

        tableSelect.innerHTML = '';

        result.tables.forEach(tableName => {
            const opt = document.createElement('option');
            opt.value = tableName;
            opt.textContent = tableName;
            tableSelect.appendChild(opt);
        });

        if (result.tables.length > 0) {
            await loadProjectionColumns();  
        }

        tableSelect.addEventListener('change', loadProjectionColumns);

    } catch (err) {
        console.error("Error loading tables:", err);
    }
}

async function loadProjectionColumns() {
    const tableSelect = document.getElementById('projectionTableSelect');
    const container   = document.getElementById('projectionColumnsContainer');
    if (!tableSelect || !container) return;

    const tableName = tableSelect.value;
    container.innerHTML = '';

    if (!tableName) return;

    try {
        const response = await fetch(`/schema/columns?table=${encodeURIComponent(tableName)}`, {
            method: 'GET'
        });
        const result = await response.json();

        if (!result.success) {
            console.error(result.message || "Failed to load columns.");
            return;
        }

        result.columns.forEach(colName => {
            const label = document.createElement('label');
            label.style.marginRight = '12px';

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.name = colName;
            cb.value = colName;

            label.appendChild(cb);
            label.appendChild(document.createTextNode(' ' + colName));

            container.appendChild(label);
        });

    } catch (err) {
        console.error("Error loading columns:", err);
    }
}


// ---------------------------------------------------------------
// Initializes the webpage functionalities.
// Add or remove event listeners based on the desired functionalities.
window.onload = function () {
    checkDbConnection();
    fetchTableData();
    loadProjectionTables();
    document.getElementById("resetAppUserTable")
    .addEventListener("click", resetAppUserTable);
    document.getElementById("refreshPhotocards").addEventListener("click", fetchAndDisplayPhotocards); //3
    document.getElementById("filterGroupsBtn").addEventListener("click", fetchAndDisplayGroups); //6
    document.getElementById("showAllGroupsBtn").addEventListener("click", showAllGroups); //6
    document.getElementById("fetchActiveTraders").addEventListener("click", fetchActiveTraders); //8
    document.getElementById("updateAppUserForm").addEventListener("submit", updateAppUser);
    document.getElementById("searchPostsForm").addEventListener("submit", searchPosts); 
    document.getElementById("btnRegionActivity")
            .addEventListener("click", loadRegionActivity);
    document.getElementById("btnTwiceCollectors")
            .addEventListener("click", loadTwiceCollectors);
    document.getElementById("addCondBtn").addEventListener("click", addNewConditionRow);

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
    fetchAndDisplayPhotocards();
}


