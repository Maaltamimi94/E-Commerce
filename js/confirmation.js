const urlParams = new URLSearchParams(window.location.search);
const orderId = urlParams.get("id");

async function loadConfirmation() {
    const orderNumberEl = document.getElementById("order-number");
    const orderStatusEl = document.getElementById("order-status");
    const container = document.getElementById("items");
    const totalEl = document.getElementById("order-total");

    if (!orderId) {
        if (orderNumberEl) orderNumberEl.textContent = "Invalid Order ID";
        return;
    }

    if (orderNumberEl) {
        orderNumberEl.textContent = orderId;
    }

    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) {
        window.location.href = "login.html";
        return;
    }
    
    // جلب معلومات الطلب (بما فيها الـ status)
    let { data: order, error: orderError } = await supabaseClient
        .from("order")
        .select("*")
        .eq("order_id", orderId)
        .maybeSingle();

    if (!order) {
        const res = await supabaseClient
            .from("order")
            .select("*")
            .eq("id", orderId)
            .maybeSingle();
        order = res.data;
    }
        
    // عرض حالة الطلب للعميل
    if (orderStatusEl && order) {
        orderStatusEl.textContent = order.status || "Pending";
    }
    
    // جلب عناصر الطلب (Order Items)
    let { data: items, error: itemsError } = await supabaseClient
        .from("order_item")
        .select("*, product(name)")
        .eq("order_id", orderId);

    if (!items || items.length === 0) {
        const resItems = await supabaseClient
            .from("order_item")
            .select("*, product(name)")
            .eq("order_id", Number(orderId));
        items = resItems.data || [];
    }
    
    // عرض المنتجات
    if (container) {
        container.replaceChildren();
        if (items && items.length > 0) {
            items.forEach(item => {
                const p = document.createElement("p");
                const productName = item.product ? item.product.name : "Product";
                const itemPrice = Number(item.price || 0);
                const itemQty = Number(item.quantity || 1);
                p.textContent = `${productName} × ${itemQty} — AED ${(itemPrice * itemQty).toFixed(2)}`;
                container.appendChild(p);
            });
        } else {
            container.innerHTML = "<p>No items found for this order.</p>";
        }
    }
    
    // عرض المجموع الكلي
    if (totalEl && order) {
        const totalAmount = Number(order.total || order.total_amount || 0);
        totalEl.textContent = `Total: AED ${totalAmount.toFixed(2)}`;
    }
}

loadConfirmation();