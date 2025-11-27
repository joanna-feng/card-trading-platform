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

async function fetchAndDisplayGroups() {
    const tableBody = document.getElementById('groupsTable').querySelector('tbody');
    const messageElement = document.getElementById('groupsResultMsg');
    
    // Get selected group types from checkboxes
    const selectedTypes = [];
    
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
        tableBody.innerHTML = '';
        return;
    }
    
    const queryString = selectedTypes.join(',');
    
    const response = await fetch(`/groups/by-type?groupTypes=${queryString}`, {
        method: 'GET'
    });
    
    const responseData = await response.json();
    const groups = responseData.data;

    tableBody.innerHTML = '';
    
    if (groups.length === 0) {
        messageElement.textContent = "No groups found for selected types.";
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
}

// Show all groups
function showAllGroups() {
    document.getElementById('femaleCheckbox').checked = true;
    document.getElementById('maleCheckbox').checked = true;
    document.getElementById('mixedCheckbox').checked = true;
    fetchAndDisplayGroups();
}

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


// ---------------------------------------------------------------
// Initializes the webpage functionalities.
// Add or remove event listeners based on the desired functionalities.
window.onload = function() {
    checkDbConnection();
    fetchTableData();
    document.getElementById("refreshPhotocards").addEventListener("click", fetchAndDisplayPhotocards);
    document.getElementById("filterGroupsBtn").addEventListener("click", fetchAndDisplayGroups);
    document.getElementById("showAllGroupsBtn").addEventListener("click", showAllGroups);
    document.getElementById("fetchActiveTraders").addEventListener("click", fetchActiveTraders);
};

// General function to refresh the displayed table data. 
// You can invoke this after any table-modifying operation to keep consistency.
function fetchTableData() {
    fetchAndDisplayPhotocards();
}
