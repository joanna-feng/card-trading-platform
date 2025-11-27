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

// Search Posts with AskForCardID + OfferCardID (no more groupName/memberName)
async function searchPosts(event) {
    event.preventDefault();

    const region   = document.getElementById('filterRegion').value || null;
    const status   = document.getElementById('filterStatus').value || null;
    const userID   = document.getElementById('filterUserID').value || null;
    const fromDate = document.getElementById('filterFromDate').value || null;
    const toDate   = document.getElementById('filterToDate').value || null;

    const response = await fetch('/search-posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region, status, userID, fromDate, toDate })
    });

    const data = await response.json();
    const tableBody = document.querySelector('#postsTable tbody');
    tableBody.innerHTML = '';

    data.rows.forEach(row => {
        const tr = document.createElement('tr');

        // row: [postID, status, dateTime, userID, region, askCardID, offerCardID]
        const [
            postID, statusTxt, dateTime, uid,
            regionTxt, offerCardID, askCardID
        ] = row;

        const dateOnly = dateTime ? dateTime.split("T")[0] : "";

        const columns = [
            postID,
            statusTxt,
            dateOnly,
            uid,
            regionTxt,
            offerCardID ?? "",
            askCardID ?? ""
        ];

        columns.forEach(col => {
            const td = document.createElement('td');
            td.textContent = col;
            tr.appendChild(td);
        });

        tableBody.appendChild(tr);
    });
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

// ---------------------------------------------------------------
// Initializes the webpage functionalities.
// Add or remove event listeners based on the desired functionalities.
window.onload = function() {
    checkDbConnection();
    document.getElementById("updateAppUserForm").addEventListener("submit", updateAppUser);
    document.getElementById("searchPostsForm").addEventListener("submit", searchPosts); 
    document.getElementById("btnRegionActivity")
            .addEventListener("click", loadRegionActivity);
    document.getElementById("btnTwiceCollectors")
            .addEventListener("click", loadTwiceCollectors);
};

