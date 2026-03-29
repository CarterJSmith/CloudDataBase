async function apiCall(path, method, body = null) {
  // 1. Safely construct the URL to prevent double slashes
  const baseUrl = CONFIG.API_URL.replace(/\/$/, ''); 
  const safePath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${safePath}`;

  const options = {
    method: method.toUpperCase(),
    headers: { 
      "Content-Type": "application/json",
      "Accept": "application/json" // Explicitly tell API Gateway we want JSON back
    },
  };

  // 2. Programmatically enforce which methods get a body
  const allowedBodyMethods = ['POST', 'PUT', 'PATCH', 'GET'];
  if (body && allowedBodyMethods.includes(options.method)) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);

  // 3. Safely parse the response body
  let data = null;
  const contentType = response.headers.get("content-type");
  
  if (contentType && contentType.includes("application/json")) {
    data = await response.json();
  } 
  else {
    // If API Gateway returns plain text (e.g., 502 Bad Gateway)
    const textData = await response.text();
    data = { error: textData || "Unexpected non-JSON response" };
  }

  // 4. Throw a more informative error object
  if (!response.ok) {
    const errorMsg = data.error || data.message || `HTTP Error ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status; 
    throw error;
  }

  return data;
}

// Attach to the new search form
document.getElementById('admin-search-form').addEventListener('submit', async function(event) {
    event.preventDefault();
    
    const query = document.getElementById('admin-search-query').value.trim();
    const resultsContainer = document.getElementById('admin-search-results');
    
    if (!query) return;

    // Show a loading state
    resultsContainer.innerHTML = '<p class="text-white/60 text-center mt-10 flex items-center justify-center gap-2"><span class="material-symbols-outlined animate-spin">sync</span> Searching...</p>';

    try {
    const response = await apiCall(`admin/orders/${encodeURIComponent(query)}`, 'GET');
    
    if (response.orders && response.orders.length > 0) {
        renderOrderResults(response.orders, resultsContainer);
    } else {
        resultsContainer.innerHTML = '<p class="text-white/40 text-center py-10">No orders found for this query.</p>';
    }
} catch (error) {
    console.error("Search API Error:", error);
    resultsContainer.innerHTML = `<p class="text-red-500 text-center py-10">Error: ${error.message}</p>`;
}

// New dedicated rendering function
function renderOrderResults(orders, container) {
    try {
        console.log("Rendering orders:", orders);
        container.innerHTML = orders.map(order => {
            const rawTotal = parseFloat(order.totalCost);
            const displayTotal = isNaN(rawTotal) ? "0.00" : rawTotal.toFixed(2);

            // 2. SAFE ITEMS HANDLING
            // Ensure items is always an array so .map() doesn't crash
            const items = Array.isArray(order.items) ? order.items : [];

            return `
    <div class="bg-surface-light border border-white/10 rounded-2xl p-6 mb-6 transition-all hover:border-white/20">
        <div class="flex justify-between items-start mb-6">
            <div>
                <div class="flex items-center gap-3">
                    <h3 class="text-xl font-noto-serif font-bold text-white">Order #${order.orderNum}</h3>
                    
                    ${(() => {
                        const status = order.status || 'order-placed';
                        const statusStyles = {
                            'order-placed': 'bg-brand-orange/20 text-brand-orange border-brand-orange/20',
                            'ready': 'bg-green-500/20 text-green-400 border-green-500/20',
                            'picked-up': 'bg-white/5 text-white/30 border-white/10',
                            'default': 'bg-white/10 text-white border-white/20'
                        };
                        const activeStyle = statusStyles[status] || statusStyles['default'];
                        
                        return `
                            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${activeStyle}">
                                ${status.replace('-', ' ')}
                            </span>
                        `;
                    })()}
                </div>
                <p class="text-xs text-white/40 uppercase tracking-widest mt-1">
                    ${order.createdAt ? new Date(order.createdAt).toLocaleString() : 'N/A'}
                </p>
            </div>
            <div class="text-right">
                <p class="text-xs text-white/40 uppercase tracking-widest mb-1">Total</p>
                <p class="text-2xl font-bold text-brand-orange">$${displayTotal}</p>
            </div>
        </div>

        <div class="space-y-3 mb-8">
            <p class="text-xs text-white/60 font-bold uppercase tracking-widest border-b border-white/5 pb-2">Order Items</p>
            ${items.map(item => `
                <div class="flex justify-between text-sm">
                    <span class="text-white/80">
                        <span class="text-brand-orange font-bold">${item.quantity || 1}x</span> 
                        ${item.itemName || item.name || 'Item'}
                    </span>
                    <span class="text-white/80">$${item.price ? parseFloat(item.price).toFixed(2) : "0.00"}</span>
                </div>
            `).join('')}
        </div>

        <div class="flex flex-col sm:flex-row gap-2 pt-6 border-t border-white/5">
            <button onclick="updateStatus('${order.phoneNumber}', '${order.createdAt}', 'ready')" 
                    class="flex-1 px-4 py-2.5 rounded-lg bg-green-600/10 hover:bg-green-600 text-green-500 hover:text-white text-xs font-bold transition-all border border-green-600/20 uppercase tracking-widest">
                Ready
            </button>
            <button onclick="updateStatus('${order.phoneNumber}', '${order.createdAt}', 'picked-up')" 
                    class="flex-1 px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/20 text-white/60 text-xs font-bold transition-all border border-white/10 uppercase tracking-widest">
                Picked Up
            </button>
            <button onclick="updateStatus('${order.phoneNumber}', '${order.createdAt}', 'Delete')" 
                    class="sm:w-12 px-4 py-2.5 rounded-lg bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white text-xs font-bold transition-all border border-red-600/20 uppercase tracking-widest flex items-center justify-center">
                <span class="material-symbols-outlined text-sm">delete</span>
            </button>
        </div>
    </div>
`;
        }).join('');
    } catch (renderError) {
        console.error("Critical Render Error:", renderError);
        container.innerHTML = `<p class="text-red-400 text-center py-10">Display Error: Check browser console for details.</p>`;
    }
}
});

//button click handlers for status updates
async function updateStatus(phoneNumber, createdAt, newStatus) { 
    try {
        await apiCall(`admin/orders/${phoneNumber}/status`, 'PATCH', { 
            status: newStatus,
            createdAt: createdAt 
        });
        
        showToast(`Order marked as ${newStatus}`);
        // Refresh search
        document.getElementById('admin-search-form').dispatchEvent(new Event('submit'));
    } catch (error) {
        console.error("Status Update Error:", error);
    }
}

// ==========================================
// DATA MODEL
// ==========================================
const menuData = [
    {
        category: "Starters",
        items: [
            { id: "st1", name: "Masa Crusted Calamari", desc: "Chipotle aioli, pickled red onion, micro cilantro, charred lime.", price: 16.00, img: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&q=80&w=400&h=300" },
            { id: "st2", name: "Charred Street Corn Dip", desc: "Roasted sweet corn, lime-infused crema, aged cotija, smoked paprika, and house-made blue corn chips.", price: 14.00, img: "https://images.unsplash.com/photo-1768716574889-e9af8e7f7ae8?auto=format&fit=crop&q=80&w=400&h=300" }
        ]
    },
    {
        category: "Tacos (Tres)",
        items: [
            { id: "tc1", name: "Al Pastor Del Mar", desc: "Achiote-marinated seabass, grilled pineapple salsa, salsa verde.", price: 21.00, img: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&q=80&w=400&h=300" },
            { id: "tc2", name: "Wagyu Barbacoa", desc: "Slow-braised wagyu beef, crispy leeks, bone marrow crema.", price: 24.00, img: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&q=80&w=400&h=300" }
        ]
    },
    {
        category: "Mains",
        items: [
            { id: "mn1", name: "Mole Coloradito", desc: "Roasted half duck, 24-ingredient mole, plantain puree, sesame.", price: 34.00, img: "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&q=80&w=400&h=300" },
            { id: "mn2", name: "Pollo Asado", desc: "Wood-fired chicken, charred cebollitas, salsa macha, hand-pressed tortillas.", price: 28.00, img: "https://images.unsplash.com/photo-1598514982205-f36b96d1e8d4?auto=format&fit=crop&q=80&w=400&h=300" }
        ]
    }
];

// Application State
let cart = [];
const TAX_RATE = 0.085;

// ==========================================
// INITIALIZATION & RENDER LOGIC
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    renderMenu();
    updateCartUI();
    switchView('home');
});

function renderMenu() {
    const container = document.getElementById('menu-container');
    let html = '';

    menuData.forEach(category => {
        html += `
            <div>
                <h3 class="text-brand-orange font-bold uppercase tracking-widest text-sm mb-6 border-b border-white/10 pb-2">${category.category}</h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        `;

        category.items.forEach(item => {
            html += `
                <div class="bg-surface-light border border-white/5 rounded-xl overflow-hidden hover:border-brand-orange/50 transition-colors group flex flex-col">
                    <div class="h-48 overflow-hidden relative">
                        <img src="${item.img}" alt="${item.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                        <div class="absolute inset-0 bg-gradient-to-t from-surface-light to-transparent"></div>
                    </div>
                    <div class="p-5 flex flex-col flex-grow">
                        <div class="flex justify-between items-start mb-2">
                            <h4 class="font-bold text-lg pr-4">${item.name}</h4>
                            <span class="text-brand-orange font-bold whitespace-nowrap">$${item.price.toFixed(2)}</span>
                        </div>
                        <p class="text-sm text-white/50 mb-6 flex-grow leading-relaxed">${item.desc}</p>
                        <button onclick="addToCart('${item.id}')" class="w-full bg-white/5 hover:bg-brand-orange hover:text-surface-darker text-white font-bold py-3 rounded-lg text-sm uppercase tracking-wider transition-colors flex items-center justify-center">
                            <span class="material-symbols-outlined text-sm mr-2">add_shopping_cart</span> Add to Order
                        </button>
                    </div>
                </div>
            `;
        });

        html += `</div></div>`;
    });

    container.innerHTML = html;
}

// ==========================================
// UI HELPERS (Toast Notification)
// ==========================================
function showToast(message) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'bg-brand-green text-surface-darker px-5 py-3 rounded-lg shadow-xl font-bold text-sm flex items-center toast-enter';
    toast.innerHTML = `<span class="material-symbols-outlined mr-2 text-lg">check_circle</span> ${message}`;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(100%)';
        toast.style.transition = 'all 0.3s ease-in';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ==========================================
// CART LOGIC
// ==========================================
function addToCart(itemId) {
    let product = null;
    menuData.forEach(cat => {
        const found = cat.items.find(i => i.id === itemId);
        if (found) product = found;
    });

    if (!product) return;

    const itemIndex = cart.findIndex(i => i.id === itemId);
    
    if (itemIndex > -1) {
        cart[itemIndex].quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    updateCartUI();
    showToast(`${product.name} added`);
}

function updateQuantity(itemId, delta) {
    const itemIndex = cart.findIndex(i => i.id === itemId);
    if (itemIndex === -1) return;

    cart[itemIndex].quantity += delta;
    
    if (cart[itemIndex].quantity <= 0) {
        cart.splice(itemIndex, 1);
    }
    
    updateCartUI();
}

function setQuantity(itemId, val) {
    const quantity = parseInt(val, 10);
    const itemIndex = cart.findIndex(i => i.id === itemId);
    if (itemIndex === -1) return;

    if (isNaN(quantity) || quantity <= 0) {
        cart.splice(itemIndex, 1);
    } else {
        cart[itemIndex].quantity = quantity;
    }
    
    updateCartUI();
}

function updateCartUI() {
    const cartItemsContainer = document.getElementById('cart-items');
    const checkoutListContainer = document.getElementById('checkout-items-list');
    const emptyState = document.getElementById('cart-empty-state');
    const checkoutBtn = document.getElementById('checkout-btn');
    const badge = document.getElementById('mobile-cart-badge');
    
    let totalItems = 0;
    let subtotal = 0;
    let cartHtml = '';
    let checkoutHtml = '';

    if (cart.length === 0) {
        emptyState.classList.remove('hidden');
        cartItemsContainer.classList.add('hidden');
        checkoutBtn.disabled = true;
        badge.classList.add('hidden');
    } else {
        emptyState.classList.add('hidden');
        cartItemsContainer.classList.remove('hidden');
        checkoutBtn.disabled = false;
        badge.classList.remove('hidden');

        cart.forEach(item => {
            totalItems += item.quantity;
            subtotal += (item.price * item.quantity);
            
            cartHtml += `
                <div class="flex items-center justify-between group bg-surface-dark p-3 rounded-lg border border-white/5">
                    <div class="flex-grow pr-3">
                        <h5 class="text-sm font-bold line-clamp-1">${item.name}</h5>
                        <div class="text-xs text-white/50 mt-1">$${item.price.toFixed(2)} each</div>
                    </div>
                    <div class="flex items-center space-x-1 bg-surface-light rounded-md p-1 border border-white/10 shrink-0">
                        <button onclick="updateQuantity('${item.id}', -1)" class="w-7 h-7 flex items-center justify-center text-white/50 hover:text-white rounded hover:bg-white/10 transition-colors">
                            <span class="material-symbols-outlined text-sm">remove</span>
                        </button>
                        
                        <input type="number" min="0" value="${item.quantity}" onchange="setQuantity('${item.id}', this.value)" class="w-8 bg-transparent text-center text-sm font-bold text-white border-none focus:ring-0 p-0 m-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                        
                        <button onclick="updateQuantity('${item.id}', 1)" class="w-7 h-7 flex items-center justify-center text-white/50 hover:text-white rounded hover:bg-white/10 transition-colors">
                            <span class="material-symbols-outlined text-sm">add</span>
                        </button>
                    </div>
                </div>
            `;

            checkoutHtml += `
                <div class="flex justify-between items-start">
                    <div class="pr-4">
                        <span class="text-sm font-bold">${item.name}</span>
                        <span class="text-xs text-brand-orange ml-2 font-bold">x${item.quantity}</span>
                    </div>
                    <span class="text-sm shrink-0">$${(item.price * item.quantity).toFixed(2)}</span>
                </div>
            `;
        });
    }

    const tax = subtotal * TAX_RATE;
    const total = subtotal + tax;

    document.getElementById('cart-item-count').textContent = `${totalItems} Items`;
    badge.textContent = totalItems;
    
    cartItemsContainer.innerHTML = cartHtml;
    checkoutListContainer.innerHTML = checkoutHtml;

    const sStr = `$${subtotal.toFixed(2)}`;
    const tStr = `$${tax.toFixed(2)}`;
    const totStr = `$${total.toFixed(2)}`;

    document.getElementById('cart-subtotal').textContent = sStr;
    document.getElementById('cart-tax').textContent = tStr;
    document.getElementById('cart-total').textContent = totStr;

    document.getElementById('checkout-subtotal').textContent = sStr;
    document.getElementById('checkout-tax').textContent = tStr;
    document.getElementById('checkout-total').textContent = totStr;
}

// ==========================================
// VIEW ROUTING
// ==========================================
function switchView(viewName) {
    const views = {
        'home': document.getElementById('home-view'),
        'menu': document.getElementById('menu-view'),
        'locations': document.getElementById('locations-view'),
        'checkout': document.getElementById('checkout-view'),
        'success': document.getElementById('success-view'),
        'admin-login': document.getElementById('admin-login-view')
    };

    Object.values(views).forEach(view => {
        if(view) view.classList.add('hidden');
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (viewName === 'checkout' && cart.length === 0) {
        views['menu'].classList.remove('hidden');
        return; 
    }
    
    if (views[viewName]) {
        views[viewName].classList.remove('hidden');
    }
}

function toggleMobileCart() {
    switchView('menu');
    setTimeout(() => {
        const cartElement = document.getElementById('cart-container');
        cartElement.scrollIntoView({ behavior: 'smooth' });
    }, 100);
}

function resetApp() {
    cart = [];
    updateCartUI();
    document.getElementById('checkout-form').reset();
    switchView('home');
}

// ==========================================
// API STUB & FORM SUBMISSION
// ==========================================
async function submitOrderToAPI(orderPayload) {
    console.log("--- STUB: INITIATING API CALL ---");
    console.log("Payload directed to /api/v1/orders:", JSON.stringify(orderPayload, null, 2));

    //API CALL
    const response = await apiCall('/order', 'POST', orderPayload);
    console.log("--- API RESPONSE ---");
    console.log(response);
    return response;
}

async function handleCheckoutSubmit(event) {
    event.preventDefault();
    
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    const form = event.target;
    const formData = new FormData(form);
    
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * TAX_RATE;
    const total = subtotal + tax;

    const orderPayload = {
        customerInfo: {
            firstName: formData.get('firstName'),
            lastName: formData.get('lastName'),
            email: formData.get('email'),
            phone: formData.get('phone')
        },
        fulfillmentMethod: formData.get('fulfillment'),
        items: cart.map(item => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            price: item.price
        })),
        totals: {
            subtotal: subtotal.toFixed(2),
            tax: tax.toFixed(2),
            total: total.toFixed(2)
        },
        paymentToken: "tok_simulated_12345" 
    };

    const btn = document.getElementById('submit-order-btn');
    const btnText = document.getElementById('btn-text');
    const btnSpinner = document.getElementById('btn-spinner');
    
    btn.disabled = true;
    btnText.textContent = "Processing...";
    btnSpinner.classList.remove('hidden');

    try {
        const response = await submitOrderToAPI(orderPayload);
        
        if (response.success) {
            document.getElementById('order-number-display').textContent = `Order #${response.orderId}`;
            switchView('success');
        } else {
            throw new Error(response.message || "Failed to process order.");
        }
    } catch (error) {
        console.error("Order submission failed:", error);
        alert("There was an issue processing your order. Please try again.");
    } finally {
        btn.disabled = false;
        btnText.textContent = "Place Order";
        btnSpinner.classList.add('hidden');
    }
}

// --- Cognito Setup ---
const poolData = {
    UserPoolId: CONFIG.COGNITO.USER_POOL_ID,
    ClientId: CONFIG.COGNITO.CLIENT_ID
};
const userPool = new AmazonCognitoIdentity.CognitoUserPool(poolData);
let currentAuthToken = null; // Store the JWT in memory

// --- DOM Elements ---
const navAdmin = document.getElementById('nav-admin');
const adminLoginForm = document.getElementById('admin-login-form');
const adminLookupForm = document.getElementById('admin-lookup-form');
const btnAdminLogout = document.getElementById('btn-admin-logout');

// --- View Navigation ---
navAdmin.addEventListener('click', (e) => {
    e.preventDefault();
    // Check if already logged in session exists
    const cognitoUser = userPool.getCurrentUser();
    if (cognitoUser != null) {
        cognitoUser.getSession((err, session) => {
            if (err) {
                switchView('admin-login');
                return;
            }
            currentAuthToken = session.getIdToken().getJwtToken();
            switchView('admin-dashboard');
        });
    } else {
        switchView('admin-login');
    }
});

// --- Authentication Logic ---
adminLoginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('admin-username').value;
    const password = document.getElementById('admin-password').value;
    const errorDisplay = document.getElementById('admin-login-error');
    const btn = document.getElementById('btn-admin-login');

    btn.textContent = "Authenticating...";
    errorDisplay.classList.add('hidden');

    const authenticationData = { Username: username, Password: password };
    const authenticationDetails = new AmazonCognitoIdentity.AuthenticationDetails(authenticationData);
    
    const userData = { Username: username, Pool: userPool };
    const cognitoUser = new AmazonCognitoIdentity.CognitoUser(userData);

    cognitoUser.authenticateUser(authenticationDetails, {
        onSuccess: function (result) {
            // Store the ID token for API Gateway Authorizer
            currentAuthToken = result.getIdToken().getJwtToken();
            adminLoginForm.reset();
            btn.textContent = "Sign In";
            switchView('admin-dashboard');
        },
        onFailure: function (err) {
            console.error("Login failed:", err);
            errorDisplay.textContent = err.message || "Invalid credentials.";
            errorDisplay.classList.remove('hidden');
            btn.textContent = "Sign In";
        }
    });
});

// --- Logout Logic ---
btnAdminLogout.addEventListener('click', () => {
    const cognitoUser = userPool.getCurrentUser();
    if (cognitoUser != null) {
        cognitoUser.signOut();
    }
    currentAuthToken = null;
    switchView('home');
    showToast("Successfully logged out.");
});

// --- Authenticated API Call Logic ---
adminLookupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = document.getElementById('lookup-query').value;
    const resultsContainer = document.getElementById('lookup-results');
    
    resultsContainer.innerHTML = `<p class="text-white/40 text-center mt-10">Searching...</p>`;

    try {
        // We reuse your existing apiCall structure, but we MUST pass the token
        const response = await authenticatedApiCall(`/order?query=${encodeURIComponent(query)}`, 'GET');
        
        // Render the results securely
        resultsContainer.innerHTML = `
            <div class="border-b border-white/10 pb-4 mb-4">
                <h3 class="text-xl font-bold text-brand-orange">Order #${response.orderNum || query}</h3>
                <p class="text-sm text-white/60">Status: <span class="text-brand-green">${response.status}</span></p>
            </div>
            <pre class="text-xs text-white/80 overflow-x-auto">${JSON.stringify(response, null, 2)}</pre>
        `;
    } catch (error) {
        resultsContainer.innerHTML = `<p class="text-red-500 text-center mt-10">Error: ${error.message}</p>`;
    }
});

// Wrapper function to inject the Authorization header securely
async function authenticatedApiCall(path, method, body = null) {
    const baseUrl = CONFIG.API_URL.replace(/\/$/, ''); 
    const safePath = path.startsWith('/') ? path : `/${path}`;
    
    const options = {
        method: method.toUpperCase(),
        headers: { 
            "Content-Type": "application/json",
            "Accept": "application/json",
            // INJECT THE JWT TOKEN HERE
            "Authorization": currentAuthToken 
        },
    };

    const response = await fetch(`${baseUrl}${safePath}`, options);
    
    if (response.status === 401) {
        // Token expired or invalid
        switchView('admin-login');
        throw new Error("Session expired. Please log in again.");
    }

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || `HTTP ${response.status}`);
    return data;
}