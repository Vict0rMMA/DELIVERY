"""
Rutas para el módulo de delivery local
Maneja negocios, productos y pedidos
"""

from fastapi import APIRouter, HTTPException
from typing import List, Dict
from app.utils import load_json, save_json, calculate_distance, get_current_timestamp, validate_coordinates

router = APIRouter()


@router.get("/businesses")
async def get_businesses():
    """Obtiene todos los negocios"""
    businesses = load_json("businesses.json")
    return {"businesses": businesses}


@router.get("/businesses/{business_id}")
async def get_business(business_id: int):
    """Obtiene un negocio por ID"""
    businesses = load_json("businesses.json")
    business = next((b for b in businesses if b["id"] == business_id), None)
    if not business:
        raise HTTPException(status_code=404, detail="Negocio no encontrado")
    return business


@router.get("/businesses/{business_id}/products")
async def get_business_products(business_id: int):
    """Obtiene productos de un negocio"""
    products = load_json("products.json")
    business_products = [p for p in products if p["business_id"] == business_id and p.get("available", True)]
    return {"products": business_products}


@router.get("/products")
async def get_all_products(category: str = None):
    """
    Obtiene todos los productos (incluyendo productos de Jumbo)
    
    Args:
        category: Filtrar por categoría (opcional)
    """
    products = load_json("products.json")
    jumbo_products = load_json("jumbo_products.json")
    
    # Combinar productos locales con productos de Jumbo
    all_products = products + jumbo_products
    
    # Filtrar por categoría si se especifica
    if category:
        all_products = [p for p in all_products if p.get("category", "").lower() == category.lower()]
    
    return {
        "products": all_products, 
        "count": len(all_products),
        "category": category
    }


@router.get("/products/jumbo")
async def get_jumbo_products(category: str = None):
    """
    Obtiene productos scrapeados de Jumbo Colombia
    
    Args:
        category: Filtrar por categoría (opcional)
    """
    jumbo_products = load_json("jumbo_products.json")
    
    # Filtrar por categoría si se especifica
    if category:
        jumbo_products = [p for p in jumbo_products if p.get("category", "").lower() == category.lower()]
    
    # Obtener categorías únicas
    categories = list(set([p.get("category", "Sin categoría") for p in jumbo_products]))
    
    return {
        "products": jumbo_products, 
        "count": len(jumbo_products), 
        "source": "Jumbo Colombia",
        "categories": categories,
        "category": category
    }


@router.post("/orders")
async def create_order(order_data: dict):
    """
    Crea un nuevo pedido
    {
        "customer_name": "Juan Pérez",
        "customer_phone": "+57 300 1234567",
        "customer_address": "Calle 50 #30-20",
        "customer_lat": 6.2088,
        "customer_lng": -75.5704,
        "business_id": 1,
        "products": [{"product_id": 1, "quantity": 2}],
        "payment_method": "efectivo"
    }
    """
    orders = load_json("orders.json")
    products = load_json("products.json")
    businesses = load_json("businesses.json")
    
    # Validar negocio
    business = next((b for b in businesses if b["id"] == order_data["business_id"]), None)
    if not business:
        raise HTTPException(status_code=404, detail="Negocio no encontrado")
    
    # Validar productos y calcular total
    total = 0
    order_products = []
    for item in order_data["products"]:
        product = next((p for p in products if p["id"] == item["product_id"]), None)
        if not product:
            raise HTTPException(status_code=404, detail=f"Producto {item['product_id']} no encontrado")
        if not product.get("available", True):
            raise HTTPException(status_code=400, detail=f"Producto {product['name']} no disponible")
        
        quantity = item.get("quantity", 1)
        subtotal = product["price"] * quantity
        total += subtotal
        order_products.append({
            "product_id": product["id"],
            "product_name": product["name"],
            "quantity": quantity,
            "unit_price": product["price"],
            "subtotal": subtotal
        })
    
    # Validar coordenadas del cliente
    if not validate_coordinates(order_data["customer_lat"], order_data["customer_lng"]):
        raise HTTPException(
            status_code=400, 
            detail="Coordenadas fuera del rango válido para Medellín"
        )
    
    # Validar que hay productos en el pedido
    if not order_products:
        raise HTTPException(status_code=400, detail="El pedido debe contener al menos un producto")
    
    # Calcular distancia y tiempo estimado
    distance = calculate_distance(
        business["latitude"], business["longitude"],
        order_data["customer_lat"], order_data["customer_lng"]
    )
    # Tiempo estimado: tiempo base del negocio + 2 minutos por kilómetro
    estimated_time = int(business.get("delivery_time", 30) + (distance * 2))
    
    # Crear pedido
    from datetime import datetime
    new_order = {
        "id": len(orders) + 1,
        "customer_name": order_data["customer_name"],
        "customer_phone": order_data["customer_phone"],
        "customer_address": order_data["customer_address"],
        "customer_lat": order_data["customer_lat"],
        "customer_lng": order_data["customer_lng"],
        "business_id": business["id"],
        "business_name": business["name"],
        "business_lat": business["latitude"],
        "business_lng": business["longitude"],
        "products": order_products,
        "total": total,
        "distance_km": round(distance, 2),
        "estimated_time": estimated_time,
        "payment_method": order_data.get("payment_method", "efectivo"),
        "payment_status": "pendiente",
        "status": "pendiente",
        "delivery_person": None,
        "courier_phone": None,
        "created_at": get_current_timestamp(),
        "status_history": [{
            "status": "pendiente",
            "timestamp": datetime.now().isoformat()
        }]
    }
    
    orders.append(new_order)
    save_json("orders.json", orders)
    
    return {"order": new_order, "message": "Pedido creado exitosamente"}


@router.get("/orders")
async def get_orders():
    """Obtiene todos los pedidos"""
    orders = load_json("orders.json")
    return {"orders": orders, "count": len(orders)}


@router.get("/orders/by-phone/{phone}")
async def get_orders_by_phone(phone: str):
    """Obtiene pedidos de un cliente por su teléfono"""
    orders = load_json("orders.json")
    # Normalizar teléfono (remover espacios, guiones, etc.)
    normalized_phone = phone.replace(" ", "").replace("-", "").replace("+", "")
    customer_orders = [
        o for o in orders 
        if o["customer_phone"].replace(" ", "").replace("-", "").replace("+", "") == normalized_phone
    ]
    # Ordenar por fecha más reciente primero
    customer_orders.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return {"orders": customer_orders, "count": len(customer_orders)}


@router.get("/orders/{order_id}")
async def get_order(order_id: int):
    """Obtiene un pedido específico por ID"""
    orders = load_json("orders.json")
    order = next((o for o in orders if o["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    return {"order": order}


@router.patch("/orders/{order_id}/status")
async def update_order_status(order_id: int, status_data: dict):
    """Actualiza el estado de un pedido"""
    orders = load_json("orders.json")
    order = next((o for o in orders if o["id"] == order_id), None)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido no encontrado")
    
    old_status = order["status"]
    new_status = status_data.get("status")
    valid_statuses = ["pendiente", "preparando", "en_camino", "entregado", "cancelado"]
    if new_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Estado inválido. Válidos: {valid_statuses}")
    
    order["status"] = new_status
    
    # Asignar repartidor simulado si está en camino
    if new_status == "en_camino" and not order.get("delivery_person"):
        delivery_persons = ["Carlos", "María", "Pedro", "Ana"]
        order["delivery_person"] = f"{delivery_persons[order_id % len(delivery_persons)]}"
        order["courier_phone"] = f"+57 300 {1000000 + order_id}"
    
    # Agregar timestamp de actualización
    from datetime import datetime
    if "status_history" not in order:
        order["status_history"] = []
    order["status_history"].append({
        "status": new_status,
        "timestamp": datetime.now().isoformat()
    })
    order["updated_at"] = datetime.now().isoformat()
    
    save_json("orders.json", orders)
    
    # Enviar notificación cuando cambia el estado
    try:
        from app.routes.notifications import notify_order_status_change
        # Simular notificación (en producción sería asíncrono)
        print(f"📱 [NOTIFICACIÓN] Pedido #{order_id} cambió de '{old_status}' a '{new_status}'")
        print(f"   Cliente: {order['customer_name']} - Teléfono: {order['customer_phone']}")
    except:
        pass  # Si falla, continuar sin notificación
    
    return {"order": order, "message": f"Estado actualizado de '{old_status}' a '{new_status}'"}


@router.get("/delivery-persons")
async def get_delivery_persons():
    """
    Obtiene repartidores simulados disponibles
    (Endpoint mantenido por compatibilidad, usar /api/couriers)
    """
    from app.utils import load_json
    couriers = load_json("couriers.json")
    return {"delivery_persons": couriers}


# ==================== ENDPOINTS DE CARRITO ====================

@router.get("/cart")
async def get_cart():
    """
    Obtiene el carrito del usuario (simulado - en producción usaría sesión/usuario)
    """
    # En producción, esto vendría de la sesión del usuario
    # Por ahora retornamos estructura vacía
    return {
        "items": [],
        "total": 0,
        "item_count": 0
    }


@router.post("/cart/add")
async def add_to_cart(cart_item: dict):
    """
    Agrega un producto al carrito
    {
        "product_id": 1,
        "quantity": 2
    }
    """
    products = load_json("products.json")
    jumbo_products = load_json("jumbo_products.json")
    all_products = products + jumbo_products
    
    product = next((p for p in all_products if p["id"] == cart_item["product_id"]), None)
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    
    if not product.get("available", True):
        raise HTTPException(status_code=400, detail=f"Producto {product['name']} no disponible")
    
    quantity = cart_item.get("quantity", 1)
    
    return {
        "success": True,
        "product": {
            "id": product["id"],
            "name": product["name"],
            "price": product["price"],
            "image": product.get("image", ""),
            "category": product.get("category", ""),
            "quantity": quantity,
            "subtotal": product["price"] * quantity
        },
        "message": f"{product['name']} agregado al carrito"
    }


@router.delete("/cart/remove/{product_id}")
async def remove_from_cart(product_id: int):
    """
    Remueve un producto del carrito
    """
    products = load_json("products.json")
    jumbo_products = load_json("jumbo_products.json")
    all_products = products + jumbo_products
    
    product = next((p for p in all_products if p["id"] == product_id), None)
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    
    return {
        "success": True,
        "product_id": product_id,
        "message": f"{product['name']} removido del carrito"
    }
