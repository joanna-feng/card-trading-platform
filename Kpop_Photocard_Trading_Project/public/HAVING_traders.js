export async function fetchActiveTraders() {
    const minTrades = document.getElementById('minTrades').value;
    const tableBody = document.getElementById('activeTraderTable').querySelector('tbody');
    const messageElement = document.getElementById('activeTraderMsg');
    
    const response = await fetch(`/users/active-traders?minTrades=${minTrades}`, {
        method: 'GET'
    });
    
    const responseData = await response.json();
    const traders = responseData.data;
    
    tableBody.innerHTML = '';
    
    if (traders.length === 0) {
        messageElement.textContent = "No active traders found.";
        return;
    }
    
    traders.forEach(trader => {
        const row = tableBody.insertRow();
        row.insertCell(0).textContent = trader.USERID;
        row.insertCell(1).textContent = trader.USERNAME;
        row.insertCell(2).textContent = trader.TRADE_COUNT;
    });
    
    messageElement.textContent = `Found ${traders.length} active traders.`;
}
