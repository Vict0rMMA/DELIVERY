// Variables globales
let businesses = [];
let selectedBusiness = null;
let selectedProducts = [];
let map;
let markers = [];
let courierMarkers = [];

// Función para actualizar badge del carrito (se define aquí para que esté disponible globalmente)
function updateCartBadge() {
    const badge = document.getElementById('delivery-cart-badge');
    if (badge && typeof selectedProducts !== 'undefined') {
        const totalItems = selectedProducts.reduce((sum, p) => sum + p.quantity, 0);
        badge.textContent = totalItems;
        badge.style.display = totalItems > 0 ? 'inline-block' : 'none';
    }
    // Llamar a la función de actualización del UI del carrito si existe
    if (typeof updateDeliveryCartUI === 'function') {
        updateDeliveryCartUI();
    }
}

// Inicializar mapa mejorado con estilo moderno
function initMap() {
    map = L.map('map', {
        zoomControl: true,
        scrollWheelZoom: true,
        zoomControl: false  // Agregaremos controles personalizados
    }).setView([6.2476, -75.5658], 13);
    
    // Estilo de mapa moderno - CartoDB Positron (más limpio y moderno)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 20
    }).addTo(map);
    
    // Agregar controles de zoom personalizados en la esquina superior derecha
    L.control.zoom({
        position: 'topright'
    }).addTo(map);
    
    // Agregar control de escala
    L.control.scale({
        position: 'bottomleft',
        metric: true,
        imperial: false
    }).addTo(map);
}

// Iconos personalizados modernos con animaciones
const businessIcon = L.divIcon({
    className: 'custom-business-icon',
    html: `
        <div style="
            background: linear-gradient(135deg, #00D9A5 0%, #00C896 100%);
            width: 48px;
            height: 48px;
            border-radius: 50%;
            border: 4px solid white;
            box-shadow: 0 4px 15px rgba(0, 217, 165, 0.4), 0 0 0 3px rgba(0, 217, 165, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 22px;
            position: relative;
            animation: pulse 2s infinite;
        ">
            🏪
        </div>
        <style>
            @keyframes pulse {
                0% { transform: scale(1); box-shadow: 0 4px 15px rgba(0, 217, 165, 0.4), 0 0 0 3px rgba(0, 217, 165, 0.1); }
                50% { transform: scale(1.05); box-shadow: 0 6px 20px rgba(0, 217, 165, 0.6), 0 0 0 6px rgba(0, 217, 165, 0.2); }
                100% { transform: scale(1); box-shadow: 0 4px 15px rgba(0, 217, 165, 0.4), 0 0 0 3px rgba(0, 217, 165, 0.1); }
            }
        </style>
    `,
    iconSize: [48, 48],
    iconAnchor: [24, 24],
    popupAnchor: [0, -24]
});

const courierIcon = L.divIcon({
    className: 'custom-courier-icon',
    html: `
        <div style="
            background: linear-gradient(135deg, #FF6B9D 0%, #FF5A8A 100%);
            width: 42px;
            height: 42px;
            border-radius: 50%;
            border: 4px solid white;
            box-shadow: 0 4px 15px rgba(255, 107, 157, 0.4), 0 0 0 3px rgba(255, 107, 157, 0.1);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 20px;
            animation: bounce 2s infinite;
        ">
            🚚
        </div>
        <style>
            @keyframes bounce {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-5px); }
            }
        </style>
    `,
    iconSize: [42, 42],
    iconAnchor: [21, 21],
    popupAnchor: [0, -21]
});

// Cargar negocios
async function loadBusinesses() {
    try {
        const response = await fetch('/api/delivery/businesses');
        const data = await response.json();
        businesses = data.businesses;
        displayBusinesses();
        addBusinessesToMap();
        loadCouriers();
    } catch (error) {
        console.error('Error cargando negocios:', error);
    }
}

// Cargar repartidores
async function loadCouriers() {
    try {
        const response = await fetch('/api/couriers/available');
        const data = await response.json();
        if (data.couriers) {
            data.couriers.forEach(courier => {
                const marker = L.marker([courier.lat, courier.lng], {
                    icon: courierIcon
                }).addTo(map);
                
                marker.bindPopup(`
                    <div style="min-width: 250px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                        <div style="
                            background: linear-gradient(135deg, #D4AF37 0%, #FFD700 100%);
                            color: #0a0a0a;
                            padding: 1rem;
                            border-radius: 12px 12px 0 0;
                            margin: -12px -12px 1rem -12px;
                        ">
                            <h4 style="margin: 0; font-size: 1.2rem; font-weight: 700;">🚚 ${courier.name}</h4>
                        </div>
                        <div style="padding: 0.5rem 0;">
                            <div style="display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0;">
                                <span style="font-size: 1.1rem;">🗺️</span>
                                <span style="color: #b8b8b8; font-size: 0.9rem;"><strong style="color: #D4AF37;">Zona:</strong> ${courier.zone}</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0;">
                                <span style="font-size: 1.1rem;">🚗</span>
                                <span style="color: #b8b8b8; font-size: 0.9rem;"><strong style="color: #D4AF37;">Vehículo:</strong> ${courier.vehicle}</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0;">
                                <span style="font-size: 1.1rem;">⭐</span>
                                <span style="color: #b8b8b8; font-size: 0.9rem;"><strong style="color: #D4AF37;">Rating:</strong> ${courier.rating}</span>
                            </div>
                            <div style="margin: 1rem 0 0 0;">
                                <span style="background: linear-gradient(135deg, #D4AF37 0%, #FFD700 100%); color: #0a0a0a; padding: 0.4rem 0.8rem; border-radius: 20px; font-size: 0.85rem; font-weight: 600; display: inline-block;">✓ Disponible</span>
                            </div>
                        </div>
                    </div>
                `, {
                    maxWidth: 280,
                    className: 'custom-popup'
                });
                
                courierMarkers.push(marker);
            });
        }
    } catch (error) {
        console.error('Error cargando repartidores:', error);
    }
}

// Mostrar lista de negocios mejorada con agrupación por categorías
function displayBusinesses() {
    const list = document.getElementById('businesses-list');
    list.innerHTML = '';
    
    // Agrupar negocios por categoría
    const businessesByCategory = {};
    businesses.forEach(business => {
        const category = business.category;
        if (!businessesByCategory[category]) {
            businessesByCategory[category] = [];
        }
        businessesByCategory[category].push(business);
    });
    
    // Iconos y orden de categorías
    const categoryIcons = {
        'Comidas Rápidas': '🍔',
        'Pizzería': '🍕',
        'Restaurante': '🍽️',
        'Cafetería': '☕',
        'Farmacia': '💊',
        'Panadería': '🥖',
        'Supermercado': '🛒',
        'Veterinaria': '🐾',
        'Tienda de Mascotas': '🐕',
        'Tienda de Abarrotes': '🏪'
    };
    
    // Orden de prioridad para mostrar categorías
    const priorityCategories = ['Comidas Rápidas', 'Pizzería', 'Restaurante', 'Cafetería', 'Farmacia', 'Panadería', 'Supermercado', 'Veterinaria', 'Tienda de Mascotas', 'Tienda de Abarrotes'];
    const otherCategories = Object.keys(businessesByCategory).filter(cat => !priorityCategories.includes(cat));
    const orderedCategories = [...priorityCategories.filter(cat => businessesByCategory[cat]), ...otherCategories];
    
    orderedCategories.forEach(category => {
        if (!businessesByCategory[category]) return;
        
        // Título de categoría con icono apropiado
        const categoryTitle = document.createElement('div');
        categoryTitle.style.cssText = 'margin: 1.5rem 0 1rem 0; padding-bottom: 0.5rem; border-bottom: 2px solid #D4AF37;';
        const icon = categoryIcons[category] || '🏪';
        categoryTitle.innerHTML = `<h4 style="color: #D4AF37; font-size: 1.1rem; margin: 0; font-weight: 700;">${icon} ${category}</h4>`;
        list.appendChild(categoryTitle);
        
        // Negocios de esta categoría
        businessesByCategory[category].forEach(business => {
            const item = document.createElement('div');
            item.className = 'business-card';
            item.style.cssText = 'background: #1a1a1a; border: 2px solid #2a2a2a; border-radius: 12px; padding: 1rem; margin-bottom: 1rem; cursor: pointer; transition: all 0.3s;';
            
            const isOpen = business.is_open 
                ? '<span style="background: linear-gradient(135deg, #D4AF37 0%, #FFD700 100%); color: #0a0a0a; padding: 0.3rem 0.8rem; border-radius: 20px; font-size: 0.8rem; font-weight: 600;">✓ Abierto</span>' 
                : '<span style="background: #ff4444; color: white; padding: 0.3rem 0.8rem; border-radius: 20px; font-size: 0.8rem; font-weight: 600;">✗ Cerrado</span>';
            
            item.innerHTML = `
                <h4 style="margin: 0 0 0.5rem 0; color: #ffffff; font-size: 1.1rem;">${business.name}</h4>
                <p style="color: #b8b8b8; margin: 0.3rem 0; font-size: 0.9rem;">${business.category}</p>
                <div style="display: flex; align-items: center; gap: 1rem; margin: 0.5rem 0; flex-wrap: wrap;">
                    <span style="color: #D4AF37; font-weight: 600;">⭐ ${business.rating}</span>
                    <span style="color: #D4AF37; font-weight: 600;">⏱️ ${business.delivery_time} min</span>
                </div>
                <div style="margin: 0.8rem 0 0 0;">${isOpen}</div>
                <button onclick="selectBusiness(${business.id})" 
                        style="width: 100%; margin-top: 0.8rem; padding: 0.6rem; background: linear-gradient(135deg, #D4AF37 0%, #FFD700 100%); color: #0a0a0a; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; transition: all 0.3s;">
                    Ver Productos →
                </button>
            `;
            
            item.addEventListener('mouseenter', function() {
                this.style.borderColor = '#D4AF37';
                this.style.transform = 'translateY(-2px)';
                this.style.boxShadow = '0 4px 15px rgba(212, 175, 55, 0.3)';
            });
            
            item.addEventListener('mouseleave', function() {
                if (!selectedBusiness || selectedBusiness.id !== business.id) {
                    this.style.borderColor = '#2a2a2a';
                    this.style.transform = 'translateY(0)';
                    this.style.boxShadow = 'none';
                }
            });
            
            item.onclick = () => {
                selectBusiness(business.id);
                // Centrar mapa en el negocio seleccionado
                map.setView([business.latitude, business.longitude], 15);
            };
            
            list.appendChild(item);
        });
    });
}

// Seleccionar negocio
async function selectBusiness(businessId) {
    selectedBusiness = businesses.find(b => b.id === businessId);
    selectedProducts = [];
    
    // Actualizar selección visual en la lista
    document.querySelectorAll('.business-card').forEach(card => {
        card.style.borderColor = '#2a2a2a';
        card.style.background = '#1a1a1a';
    });
    event.target.closest('.business-card').style.borderColor = '#D4AF37';
    event.target.closest('.business-card').style.background = '#151515';
    
    // Mostrar detalles del negocio mejorados
    document.getElementById('business-name').textContent = selectedBusiness.name;
    document.getElementById('business-info').innerHTML = `
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1.5rem; margin-bottom: 1.5rem; padding: 1.5rem; background: #151515; border-radius: 12px; border: 1px solid #2a2a2a;">
            <div>
                <p style="color: #b8b8b8; margin: 0.5rem 0;"><strong style="color: #D4AF37;">Categoría:</strong> ${selectedBusiness.category}</p>
                <p style="color: #b8b8b8; margin: 0.5rem 0;"><strong style="color: #D4AF37;">📍 Dirección:</strong> ${selectedBusiness.address}</p>
            </div>
            <div>
                <p style="color: #b8b8b8; margin: 0.5rem 0;"><strong style="color: #D4AF37;">📞 Teléfono:</strong> ${selectedBusiness.phone}</p>
                <p style="color: #b8b8b8; margin: 0.5rem 0;"><strong style="color: #D4AF37;">⭐ Rating:</strong> ${selectedBusiness.rating}</p>
                <p style="color: #b8b8b8; margin: 0.5rem 0;"><strong style="color: #D4AF37;">⏱️ Tiempo:</strong> ${selectedBusiness.delivery_time} min</p>
            </div>
        </div>
    `;
    document.getElementById('business-details').style.display = 'block';
    
    // Cargar productos
    try {
        const response = await fetch(`/api/delivery/businesses/${businessId}/products`);
        const data = await response.json();
        displayProducts(data.products);
    } catch (error) {
        console.error('Error cargando productos:', error);
    }
}

// Mostrar productos mejorados con imágenes
function displayProducts(products) {
    const list = document.getElementById('products-list');
    list.innerHTML = '<h4 style="margin-bottom: 1.5rem; color: #D4AF37; font-size: 1.5rem; border-bottom: 2px solid #D4AF37; padding-bottom: 0.5rem;">🍽️ Productos Disponibles</h4>';
    
    if (products.length === 0) {
        list.innerHTML += '<p style="color: #b8b8b8; text-align: center; padding: 2rem;">No hay productos disponibles</p>';
        return;
    }
    
    products.forEach(product => {
        if (!product.available) return;
        
        const item = document.createElement('div');
        item.className = 'product-card-modern';
        item.innerHTML = `
            <div style="position: relative; margin-bottom: 1rem;">
                <img src="${product.image || 'https://via.placeholder.com/200x200?text=Producto'}" 
                     alt="${product.name}" 
                     style="width: 100%; height: 180px; object-fit: cover; border-radius: 12px; border: 2px solid #2a2a2a;"
                     onerror="this.src='https://via.placeholder.com/200x200/1a1a1a/D4AF37?text=${encodeURIComponent(product.name.substring(0, 15))}'">
                ${!product.available ? '<div style="position: absolute; top: 0.5rem; right: 0.5rem; background: #ff4444; color: white; padding: 0.3rem 0.6rem; border-radius: 15px; font-size: 0.75rem; font-weight: 600;">Agotado</div>' : ''}
            </div>
            <h4 style="margin: 0.5rem 0; color: #ffffff; font-size: 1rem; min-height: 2.5rem; line-height: 1.3;">${product.name}</h4>
            <p style="color: #b8b8b8; margin: 0.3rem 0; font-size: 0.85rem; min-height: 2rem;">${product.description}</p>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem;">
                <p class="price" style="color: #D4AF37; font-size: 1.3rem; font-weight: 700; margin: 0;">$${product.price.toLocaleString()}</p>
                <button onclick="addProduct(${product.id}, '${product.name.replace(/'/g, "\\'")}', ${product.price})" 
                        style="background: linear-gradient(135deg, #D4AF37 0%, #FFD700 100%); color: #0a0a0a; border: none; padding: 0.6rem 1.2rem; border-radius: 25px; font-weight: 600; cursor: pointer; transition: all 0.3s; box-shadow: 0 4px 15px rgba(212, 175, 55, 0.3);">
                    + Agregar
                </button>
            </div>
        `;
        list.appendChild(item);
    });
    
    // Mostrar formulario de pedido
    document.getElementById('order-form').style.display = 'block';
    updateOrderTotal();
}

// Agregar producto al pedido
function addProduct(productId, name, price) {
    const existing = selectedProducts.find(p => p.product_id === productId);
    if (existing) {
        existing.quantity += 1;
    } else {
        selectedProducts.push({
            product_id: productId,
            name: name,
            price: price,
            quantity: 1
        });
    }
    updateSelectedProducts();
    updateOrderTotal();
    updateCartBadge();
    
    // Mostrar notificación
    if (typeof showNotification !== 'undefined') {
        showNotification(`${name} agregado al carrito`);
    }
}

// Actualizar productos seleccionados mejorado
function updateSelectedProducts() {
    const container = document.getElementById('selected-products');
    if (container) {
        container.innerHTML = '<h4 style="margin-bottom: 1rem; color: #D4AF37; font-size: 1.2rem; border-bottom: 2px solid #D4AF37; padding-bottom: 0.5rem;">🛒 Productos Seleccionados</h4>';
        
        if (selectedProducts.length === 0) {
            container.innerHTML += '<p style="color: #b8b8b8; text-align: center; padding: 1rem;">No hay productos seleccionados</p>';
        } else {
            selectedProducts.forEach((product, index) => {
                const item = document.createElement('div');
                item.className = 'product-item';
                item.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 1rem; margin-bottom: 0.8rem; background: #151515; border: 1px solid #2a2a2a; border-radius: 12px;';
                item.innerHTML = `
                    <div>
                        <strong style="color: #ffffff; font-size: 1rem;">${product.name}</strong>
                        <p style="color: #b8b8b8; margin: 0.3rem 0; font-size: 0.9rem;">Cantidad: ${product.quantity} x $${product.price.toLocaleString()}</p>
                        <p class="price" style="color: #D4AF37; font-weight: 700; font-size: 1.1rem; margin: 0.3rem 0;">Subtotal: $${(product.price * product.quantity).toLocaleString()}</p>
                    </div>
                    <button onclick="removeProduct(${index})" style="background: #ff4444; color: white; border: none; padding: 0.6rem 1rem; border-radius: 8px; font-weight: 600; cursor: pointer;">Eliminar</button>
                `;
                container.appendChild(item);
            });
        }
    }
    // Actualizar también el carrito sidebar
    updateCartBadge();
}

// Remover producto
function removeProduct(index) {
    selectedProducts.splice(index, 1);
    updateSelectedProducts();
    updateOrderTotal();
    updateCartBadge();
}

// Actualizar total mejorado
function updateOrderTotal() {
    const total = selectedProducts.reduce((sum, p) => sum + (p.price * p.quantity), 0);
    const totalElement = document.getElementById('order-total');
    if (totalElement) {
        totalElement.textContent = total.toLocaleString();
        totalElement.style.color = '#D4AF37';
    }
    // Actualizar también el total del carrito sidebar
    const cartTotal = document.getElementById('delivery-cart-total');
    if (cartTotal) {
        cartTotal.textContent = total.toLocaleString();
    }
}

// Agregar negocios al mapa mejorado
function addBusinessesToMap() {
    businesses.forEach(business => {
        const marker = L.marker([business.latitude, business.longitude], {
            icon: businessIcon
        }).addTo(map);
        
        const isOpen = business.is_open ? '<span class="badge badge-success">Abierto</span>' : '<span class="badge badge-warning">Cerrado</span>';
        
        marker.bindPopup(`
            <div style="min-width: 280px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                <div style="
                    background: linear-gradient(135deg, #D4AF37 0%, #FFD700 100%);
                    color: #0a0a0a;
                    padding: 1rem;
                    border-radius: 12px 12px 0 0;
                    margin: -12px -12px 1rem -12px;
                ">
                    <h3 style="margin: 0; font-size: 1.3rem; font-weight: 700;">${business.name}</h3>
                    <p style="margin: 0.5rem 0 0 0; opacity: 0.9; font-size: 0.9rem;">${business.category}</p>
                </div>
                <div style="padding: 0.5rem 0;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0;">
                        <span style="font-size: 1.2rem;">📍</span>
                        <span style="color: #b8b8b8; font-size: 0.9rem;">${business.address}</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0;">
                        <span style="font-size: 1.2rem;">⭐</span>
                        <span style="color: #b8b8b8; font-size: 0.9rem;"><strong style="color: #D4AF37;">${business.rating}</strong> rating</span>
                    </div>
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0;">
                        <span style="font-size: 1.2rem;">⏱️</span>
                        <span style="color: #D4AF37; font-weight: 600; font-size: 0.9rem;">${business.delivery_time} min</span>
                    </div>
                    <div style="margin: 1rem 0 0 0;">
                        ${isOpen}
                    </div>
                </div>
            </div>
        `, {
            maxWidth: 300,
            className: 'custom-popup'
        });
        
        marker.on('click', () => {
            selectBusiness(business.id);
        });
        
        markers.push(marker);
    });
}

// Crear pedido mejorado
document.getElementById('order-form-element').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (selectedProducts.length === 0) {
        if (typeof showAlert !== 'undefined') {
            showAlert('Selecciona al menos un producto para realizar el pedido', 'warning', 'Productos Requeridos');
        } else {
            alert('⚠️ Selecciona al menos un producto');
        }
        return;
    }
    
    const orderData = {
        customer_name: document.getElementById('customer-name').value,
        customer_phone: document.getElementById('customer-phone').value,
        customer_address: document.getElementById('customer-address').value,
        customer_lat: 6.2088, // Coordenadas por defecto de Medellín
        customer_lng: -75.5704,
        business_id: selectedBusiness.id,
        products: selectedProducts.map(p => ({
            product_id: p.product_id,
            quantity: p.quantity
        })),
        payment_method: document.getElementById('payment-method').value
    };
    
    try {
        const response = await fetch('/api/delivery/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });
        
        const data = await response.json();
        
        // Preparar datos para WhatsApp
        const whatsappData = {
            orderId: data.order.id,
            customerName: orderData.customer_name,
            customerPhone: orderData.customer_phone,
            customerAddress: orderData.customer_address,
            products: selectedProducts.map(p => ({
                name: p.name,
                quantity: p.quantity,
                price: p.price
            })),
            total: data.order.total,
            paymentMethod: orderData.payment_method,
            businessName: selectedBusiness.name
        };
        
        // Mostrar mensaje de éxito mejorado
        const successMsg = `Pedido creado exitosamente!\n\n` +
            `ID: ${data.order.id}\n` +
            `Total: $${data.order.total.toLocaleString()}\n` +
            `Tiempo estimado: ${data.order.estimated_time} minutos\n` +
            `Distancia: ${data.order.distance_km} km`;
        
        if (typeof showAlert !== 'undefined') {
            showAlert(
                successMsg + '\n\nPuedes hacer seguimiento de tu pedido en la página de seguimiento.',
                'success',
                '¡Pedido Creado!',
                () => {
                    // Enviar a WhatsApp después de cerrar la alerta
                    sendWhatsAppMessage(whatsappData);
                    
                    // Enviar notificación SMS simulada
                    if (typeof sendSMSNotification === 'undefined') {
                        // Definir función si no existe
                        window.sendSMSNotification = function(orderId, phone, order) {
                            const smsMessage = `🎉 MVP Delivery\n\nTu pedido #${orderId} ha sido confirmado!\n\nNegocio: ${order.business_name}\nTotal: $${order.total.toLocaleString()}\nTiempo estimado: ${order.estimated_time} min\n\nRastrea tu pedido: ${window.location.origin}/tracking?phone=${encodeURIComponent(phone)}\n\nGracias por tu compra! 🚀`;
                            console.log('📱 SMS simulado enviado a', phone);
                            setTimeout(() => {
                                if (typeof showNotification !== 'undefined') {
                                    showNotification('📱 Notificación SMS enviada a tu teléfono');
                                }
                            }, 2000);
                        };
                    }
                    sendSMSNotification(data.order.id, orderData.customer_phone, data.order);
                    
                    // Redirigir a seguimiento después de 2 segundos
                    setTimeout(() => {
                        window.location.href = `/tracking?phone=${encodeURIComponent(orderData.customer_phone)}`;
                    }, 2000);
                }
            );
        } else {
            alert('✅ ' + successMsg);
            sendWhatsAppMessage(whatsappData);
            if (typeof sendSMSNotification !== 'undefined') {
                sendSMSNotification(data.order.id, orderData.customer_phone, data.order);
            }
        }
        
        // Limpiar formulario
        document.getElementById('order-form-element').reset();
        selectedProducts = [];
        updateSelectedProducts();
        updateOrderTotal();
        document.getElementById('business-details').style.display = 'none';
        document.getElementById('order-form').style.display = 'none';
    } catch (error) {
        console.error('Error creando pedido:', error);
        if (typeof showAlert !== 'undefined') {
            showAlert(
                'Error al crear el pedido. Por favor intenta de nuevo.',
                'error',
                'Error al Crear Pedido'
            );
        } else {
            alert('❌ Error al crear el pedido. Por favor intenta de nuevo.');
        }
    }
});

// Inicializar
initMap();
loadBusinesses();
