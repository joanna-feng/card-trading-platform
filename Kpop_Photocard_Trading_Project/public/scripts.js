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

        if (attr === "userID") {
            if (!/^\d+$/.test(value)) {
                errorElem.textContent =
                    "User ID must be an integer.";
                throw new Error("Invalid userID");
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

    if (container.children.length >= 2) {
        return;
    }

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
    document.getElementById("addCondBtn").addEventListener("click", addNewConditionRow);
};

