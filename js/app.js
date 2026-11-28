const SUPABASE_URL = "https://jpyhrvgqiyvbhznlauam.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpweWhydmdxaXl2Ymh6bmxhdWFtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA4NTMwNjQsImV4cCI6MjEwNjQyOTA2NH0.2vSTthKT4jlSCR1v5VQ6lX2JrKE8JQCU9WIzHmULweg";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let allProducts = [];
let currentCategory = "all";

// ========================
// 1. إدارة المصادقة (Auth)
// ========================
async function updateNavForAuth() {
  const slot = document.getElementById("auth-nav-slot");
  if (!slot) return;

  const { data: { user } } = await supabaseClient.auth.getUser();

  if (user) {
    slot.innerHTML = `
      <span class="user-email" style="margin-right: 10px; font-weight: bold;">${user.email}</span>
      <a href="#" onclick="logout(); return false;" class="btn-logout" style="color: #ff4d4d; text-decoration: underline;">Logout</a>
    `;
  } else {
    slot.innerHTML = `
      <a href="login.html">Login</a>
      <a href="register.html">Register</a>
    `;
  }
}

async function logout() {
  await supabaseClient.auth.signOut();
  window.location.href = "login.html";
}

async function requireLogin() {
  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) {
    alert("Please log in first to access this page.");
    window.location.href = "login.html";
    return null;
  }
  return user;
}

// ========================
// 2. إدارة المنتجات والفلترة
// ========================
async function loadProducts() {
  const listEl = document.getElementById("product-list");
  if (!listEl) return;

  let response = await supabaseClient.from("products").select("*");
  if (response.error || !response.data || response.data.length === 0) {
    response = await supabaseClient.from("product").select("*");
  }

  const { data, error } = response;

  if (error) {
    console.error("Error loading products:", error.message);
    listEl.innerHTML = `<p style="color: red;">Error loading products: ${error.message}</p>`;
    return;
  }

  allProducts = data || [];
  renderProducts(allProducts);
}

function renderProducts(products) {
  const listEl = document.getElementById("product-list");
  if (!listEl) return;

  if (products.length === 0) {
    listEl.innerHTML = `<p>No products found.</p>`;
    return;
  }

  listEl.innerHTML = products.map(p => {
    const productId = p.id || p.product_id || p.ID;
    return `
      <div class="product">
        <img src="${p.image_url || p.image || 'images/placeholder.png'}" alt="${p.name}" />
        <h3>${p.name}</h3>
        <p>$${Number(p.price).toFixed(2)}</p>
        <div class="product-actions">
          <a href="product-detail.html?id=${productId}" class="btn">View Details</a>
          <button onclick="addToCart('${productId}')" class="btn">Add to Cart</button>
        </div>
      </div>
    `;
  }).join("");
}

function filterAndSortProducts() {
  const searchBox = document.getElementById("search-box");
  const sortSelect = document.getElementById("sort-select");

  let filtered = [...allProducts];

  if (currentCategory !== "all") {
    filtered = filtered.filter(p =>
      p.category && p.category.toLowerCase() === currentCategory.toLowerCase()
    );
  }

  if (searchBox && searchBox.value.trim() !== "") {
    const q = searchBox.value.trim().toLowerCase();
    filtered = filtered.filter(p => p.name.toLowerCase().includes(q));
  }

  if (sortSelect) {
    if (sortSelect.value === "price-asc") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (sortSelect.value === "price-desc") {
      filtered.sort((a, b) => b.price - a.price);
    }
  }

  renderProducts(filtered);
}

// ========================
// 3. إدارة السلة والدفع (Lab 6)
// ========================
function getCart() {
  return JSON.parse(localStorage.getItem("cart")) || [];
}

function saveCart(cart) {
  localStorage.setItem("cart", JSON.stringify(cart));
}

function addToCart(productId) {
  const product = allProducts.find(p => (p.id == productId || p.product_id == productId));
  if (!product) return;

  const pId = product.id || product.product_id;
  const cart = getCart();
  const existing = cart.find(item => item.id == pId);

  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: pId,
      name: product.name,
      price: Number(product.price),
      image: product.image_url || product.image || "",
      quantity: 1
    });
  }

  saveCart(cart);
  alert(`${product.name} added to cart!`);
}

function removeFromCart(productId) {
  let cart = getCart();
  cart = cart.filter(item => item.id != productId);
  saveCart(cart);
  renderCart();
}

function updateQuantity(productId, newQty) {
  const qty = parseInt(newQty, 10);
  let cart = getCart();

  if (qty <= 0) {
    removeFromCart(productId);
    return;
  }

  const item = cart.find(i => i.id == productId);
  if (item) {
    item.quantity = qty;
    saveCart(cart);
    renderCart();
  }
}

function renderCart() {
  const cartItemsEl = document.getElementById("cart-items");
  const subtotalEl = document.getElementById("subtotal");
  if (!cartItemsEl) return;

  const cart = getCart();

  if (cart.length === 0) {
    cartItemsEl.innerHTML = `<p>Your cart is empty.</p>`;
    if (subtotalEl) subtotalEl.textContent = "0.00";
    return;
  }

  let total = 0;
  cartItemsEl.innerHTML = cart.map(item => {
    const itemTotal = item.price * item.quantity;
    total += itemTotal;
    return `
      <div class="cart-item">
        <h4>${item.name}</h4>
        <p>Price: $${item.price.toFixed(2)}</p>
        <input type="number" min="1" value="${item.quantity}" onchange="updateQuantity('${item.id}', this.value)" />
        <p>Subtotal: $${itemTotal.toFixed(2)}</p>
        <button onclick="removeFromCart('${item.id}')">Remove</button>
      </div>
    `;
  }).join("");

  if (subtotalEl) {
    subtotalEl.textContent = total.toFixed(2);
  }
}

// دالة الانتقال لصفحة الدفع المطلوبة في Lab 6
function goToCheckout() {
  const cart = getCart();
  if (cart.length === 0) {
    alert("Your cart is empty.");
    return;
  }
  window.location.href = "checkout.html";
}

// ========================
// 4. التشغيل عند تحميل الصفحة
// ========================
document.addEventListener("DOMContentLoaded", () => {
  updateNavForAuth();
  loadProducts();
  renderCart();

  const searchBox = document.getElementById("search-box");
  const sortSelect = document.getElementById("sort-select");
  const categoryButtons = document.querySelectorAll(".category-buttons button");

  if (searchBox) searchBox.addEventListener("input", filterAndSortProducts);
  if (sortSelect) sortSelect.addEventListener("change", filterAndSortProducts);

  categoryButtons.forEach(btn => {
    btn.addEventListener("click", () => {
      currentCategory = btn.getAttribute("data-category") || "all";
      filterAndSortProducts();
    });
  });
});

// ========================
// 5. البحث الذكي (Lab 9: Smart Product Search)
// ========================
function scoreProduct(product, queryWords) {
  const categoryName = product.category?.category_name || product.category || "";
  const text = `${product.name} ${product.description || ""} ${categoryName}`.toLowerCase();
  let score = 0;
  queryWords.forEach(word => {
    if (text.includes(word)) score += 1;
  });
  return score;
}

function extractMaxPrice(query) {
  const match = query.match(/under\s+(\d+)|below\s+(\d+)/i);
  if (!match) return null;
  return Number(match[1] || match[2]);
}

function smartSearch(query, products) {
  const maxPrice = extractMaxPrice(query);
  let candidates = maxPrice ? products.filter(p => Number(p.price) <= maxPrice) : products;

  // إزالة كلمات السعر (under / below والأرقام) من كلمات البحث النصي حتى لا تؤثر على التقييم
  const cleanQuery = query.replace(/under\s+\d+|below\s+\d+/gi, "").trim();
  const queryWords = cleanQuery.toLowerCase().split(/\s+/).filter(w => w.length > 2);

  // في حال كتب المستخدم السعر فقط مثل "under 500" بدون اسم منتج
  if (queryWords.length === 0 && maxPrice) {
    return candidates.slice(0, 5);
  }

  return candidates
    .map(p => ({ product: p, score: scoreProduct(p, queryWords) }))
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(r => r.product);
}

// ربط مربع البحث الذكي بالواجهة
document.addEventListener("DOMContentLoaded", () => {
  const smartInput = document.getElementById("smart-search");
  const resultsDiv = document.getElementById("smart-results");

  if (smartInput && resultsDiv) {
    smartInput.addEventListener("input", async (e) => {
      const query = e.target.value.trim();
      if (query.length < 3) {
        resultsDiv.innerHTML = "";
        return;
      }

      // جلب المنتجات مع اسم الفئة (Category) لضمان دقة البحث
      const { data: products, error } = await supabaseClient
        .from("product")
        .select("*, category(category_name)");

      if (error || !products) {
        resultsDiv.innerHTML = "<p style='color:red;'>Error searching products.</p>";
        return;
      }

      const matches = smartSearch(query, products);

      resultsDiv.innerHTML = matches.length
        ? matches.map(p => {
            const pId = p.product_id || p.id;
            return `<p style="margin: 5px 0; padding: 8px; background: #fff; border-radius: 4px; border: 1px solid #e2e8f0;">
                      <a href="product-detail.html?id=${pId}" style="font-weight: bold; color: #2563eb; text-decoration: none;">${p.name}</a> 
                      — AED ${Number(p.price).toFixed(2)}
                    </p>`;
          }).join("")
        : "<p style='color: #64748b;'>No matches. Try different words.</p>";
    });
  }
});