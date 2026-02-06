/**
 * Sistema de alertas personalizado
 * Reemplaza los alert() nativos del navegador con alertas bonitas
 */

// Crear overlay y contenedor de alerta si no existen
function initAlertSystem() {
    if (document.getElementById('custom-alert-overlay')) {
        return; // Ya existe
    }
    
    const overlay = document.createElement('div');
    overlay.id = 'custom-alert-overlay';
    overlay.className = 'custom-alert-overlay';
    overlay.innerHTML = `
        <div class="custom-alert" id="custom-alert">
            <div class="custom-alert-icon" id="custom-alert-icon">ℹ️</div>
            <h3 class="custom-alert-title" id="custom-alert-title">Título</h3>
            <p class="custom-alert-message" id="custom-alert-message">Mensaje</p>
            <div class="custom-alert-buttons" id="custom-alert-buttons">
                <button class="custom-alert-btn custom-alert-btn-primary" id="custom-alert-ok">Aceptar</button>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);
}

// Inicializar al cargar
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAlertSystem);
} else {
    initAlertSystem();
}

/**
 * Mostrar alerta personalizada
 * @param {string} message - Mensaje a mostrar
 * @param {string} type - Tipo: 'success', 'error', 'warning', 'info'
 * @param {string} title - Título opcional
 * @param {Function} callback - Callback opcional al cerrar
 */
function showAlert(message, type = 'info', title = null, callback = null) {
    initAlertSystem();
    
    const overlay = document.getElementById('custom-alert-overlay');
    const alert = document.getElementById('custom-alert');
    const icon = document.getElementById('custom-alert-icon');
    const titleEl = document.getElementById('custom-alert-title');
    const messageEl = document.getElementById('custom-alert-message');
    const buttonsEl = document.getElementById('custom-alert-buttons');
    
    // Configurar tipo
    alert.className = `custom-alert ${type}`;
    
    // Configurar icono según tipo
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️'
    };
    icon.textContent = icons[type] || icons.info;
    
    // Configurar título
    if (title) {
        titleEl.textContent = title;
        titleEl.style.display = 'block';
    } else {
        const titles = {
            success: '¡Éxito!',
            error: 'Error',
            warning: 'Advertencia',
            info: 'Información'
        };
        titleEl.textContent = titles[type] || titles.info;
        titleEl.style.display = 'block';
    }
    
    // Configurar mensaje
    messageEl.textContent = message;
    
    // Configurar botones
    buttonsEl.innerHTML = '<button class="custom-alert-btn custom-alert-btn-primary" id="custom-alert-ok">Aceptar</button>';
    
    // Mostrar overlay
    overlay.classList.add('show');
    
    // Cerrar al hacer clic en el botón
    const okBtn = document.getElementById('custom-alert-ok');
    okBtn.onclick = () => {
        overlay.classList.remove('show');
        if (callback) callback();
    };
    
    // Cerrar al hacer clic fuera de la alerta
    overlay.onclick = (e) => {
        if (e.target === overlay) {
            overlay.classList.remove('show');
            if (callback) callback();
        }
    };
    
    // Cerrar con ESC
    const escHandler = (e) => {
        if (e.key === 'Escape') {
            overlay.classList.remove('show');
            document.removeEventListener('keydown', escHandler);
            if (callback) callback();
        }
    };
    document.addEventListener('keydown', escHandler);
}

/**
 * Mostrar confirmación personalizada
 * @param {string} message - Mensaje a mostrar
 * @param {string} title - Título opcional
 * @param {Function} onConfirm - Callback al confirmar
 * @param {Function} onCancel - Callback al cancelar
 */
function showConfirm(message, title = 'Confirmar', onConfirm = null, onCancel = null) {
    initAlertSystem();
    
    const overlay = document.getElementById('custom-alert-overlay');
    const alert = document.getElementById('custom-alert');
    const icon = document.getElementById('custom-alert-icon');
    const titleEl = document.getElementById('custom-alert-title');
    const messageEl = document.getElementById('custom-alert-message');
    const buttonsEl = document.getElementById('custom-alert-buttons');
    
    alert.className = 'custom-alert warning';
    icon.textContent = '⚠️';
    titleEl.textContent = title;
    messageEl.textContent = message;
    
    buttonsEl.innerHTML = `
        <button class="custom-alert-btn custom-alert-btn-secondary" id="custom-alert-cancel">Cancelar</button>
        <button class="custom-alert-btn custom-alert-btn-primary" id="custom-alert-confirm">Confirmar</button>
    `;
    
    overlay.classList.add('show');
    
    document.getElementById('custom-alert-confirm').onclick = () => {
        overlay.classList.remove('show');
        if (onConfirm) onConfirm();
    };
    
    document.getElementById('custom-alert-cancel').onclick = () => {
        overlay.classList.remove('show');
        if (onCancel) onCancel();
    };
    
    overlay.onclick = (e) => {
        if (e.target === overlay) {
            overlay.classList.remove('show');
            if (onCancel) onCancel();
        }
    };
}

/**
 * Enviar mensaje a WhatsApp con los detalles del pedido
 * @param {Object} orderData - Datos del pedido
 */
function sendWhatsAppMessage(orderData) {
    const {
        orderId,
        customerName,
        customerPhone,
        customerAddress,
        products,
        total,
        paymentMethod,
        businessName
    } = orderData;
    
    // Formatear productos
    const productsList = products.map((p, index) => 
        `${index + 1}. ${p.name} x${p.quantity} - $${(p.price * p.quantity).toLocaleString()}`
    ).join('\n');
    
    // Crear mensaje
    let message = `🎉 *NUEVO PEDIDO #${orderId}*\n\n`;
    
    if (businessName) {
        message += `🏪 *Negocio:* ${businessName}\n`;
    }
    
    message += `👤 *Cliente:* ${customerName}\n`;
    message += `📞 *Teléfono:* ${customerPhone}\n`;
    message += `📍 *Dirección:* ${customerAddress}\n\n`;
    message += `🛒 *Productos:*\n${productsList}\n\n`;
    message += `💰 *Total:* $${total.toLocaleString()}\n`;
    message += `💳 *Método de Pago:* ${paymentMethod === 'tarjeta' ? 'Tarjeta' : 'Efectivo'}\n\n`;
    message += `⏰ *Fecha:* ${new Date().toLocaleString('es-CO')}\n\n`;
    message += `¡Gracias por tu compra! 🚀`;
    
    // Codificar mensaje para URL
    const encodedMessage = encodeURIComponent(message);
    
    // Número de WhatsApp (puedes cambiarlo)
    const whatsappNumber = '573022641006'; // Cambia este número por el tuyo
    
    // Crear URL de WhatsApp
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`;
    
    // Abrir WhatsApp en nueva ventana
    window.open(whatsappUrl, '_blank');
}

/**
 * Enviar notificación SMS simulada (en producción usaría un servicio real como Twilio)
 * @param {number} orderId - ID del pedido
 * @param {string} phone - Teléfono del cliente
 * @param {Object} order - Datos del pedido
 */
function sendSMSNotification(orderId, phone, order) {
    // Simular envío de SMS
    const smsMessage = `🎉 MVP Delivery\n\nTu pedido #${orderId} ha sido confirmado!\n\nNegocio: ${order.business_name}\nTotal: $${order.total.toLocaleString()}\nTiempo estimado: ${order.estimated_time} min\n\nRastrea tu pedido: ${window.location.origin}/tracking?phone=${encodeURIComponent(phone)}\n\nGracias por tu compra! 🚀`;
    
    // En producción, aquí harías una llamada a una API de SMS (Twilio, etc.)
    // Por ahora, solo mostramos una notificación visual
    console.log('📱 SMS simulado enviado a', phone);
    console.log('Mensaje:', smsMessage);
    
    // Mostrar notificación visual de que se envió el SMS
    if (typeof showNotification !== 'undefined') {
        setTimeout(() => {
            showNotification('📱 Notificación SMS enviada a tu teléfono');
        }, 2000);
    }
}
