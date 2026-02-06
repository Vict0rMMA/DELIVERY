"""
Aplicación principal FastAPI - MVP Delivery Local

Sistema de delivery para negocios de barrio en Medellín, Colombia.
Utiliza web scraping para obtener datos públicos, mapa interactivo
y simulación de procesos de entrega y pago.

Arquitectura:
- Backend: FastAPI (Python)
- Almacenamiento: Archivos JSON (sin base de datos)
- Frontend: Templates HTML con JavaScript vanilla
- Mapa: Leaflet.js + OpenStreetMap
- Web Scraping: BeautifulSoup4 + Requests

Autor: Proyecto Académico
Versión: 1.0.0
"""

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
import uvicorn

from app.routes import delivery, payments, couriers, notifications

# Inicializar aplicación FastAPI
app = FastAPI(
    title="MVP Delivery Local",
    description="Plataforma de delivery para negocios de barrio en Medellín",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# Configuración de archivos estáticos (CSS, JavaScript, imágenes)
app.mount("/static", StaticFiles(directory="static"), name="static")

# Configuración de templates HTML
templates = Jinja2Templates(directory="templates")

# Registrar rutas de la API
app.include_router(delivery.router, prefix="/api/delivery", tags=["Delivery"])
app.include_router(payments.router, prefix="/api/payments", tags=["Pagos"])
app.include_router(couriers.router, prefix="/api/couriers", tags=["Repartidores"])
app.include_router(notifications.router, prefix="/api/notifications", tags=["Notificaciones"])


@app.get("/", response_class=HTMLResponse)
async def root(request: Request):
    """
    Página principal de la aplicación
    
    Muestra el mapa de Medellín con ubicaciones de negocios locales
    """
    return templates.TemplateResponse("index.html", {"request": request})


@app.get("/delivery", response_class=HTMLResponse)
async def delivery_page(request: Request):
    """
    Página del módulo de delivery
    
    Permite visualizar negocios locales, productos y crear pedidos
    """
    return templates.TemplateResponse("delivery.html", {"request": request})


@app.get("/jumbo", response_class=HTMLResponse)
async def jumbo_page(request: Request):
    """
    Página de productos scrapeados de Jumbo Colombia
    
    Muestra productos obtenidos mediante web scraping
    """
    return templates.TemplateResponse("jumbo.html", {"request": request})


@app.get("/checkout", response_class=HTMLResponse)
async def checkout_page(request: Request):
    """
    Página de checkout para procesar pagos
    
    Permite completar el proceso de pago de forma moderna y segura
    """
    return templates.TemplateResponse("checkout.html", {"request": request})


@app.get("/tracking", response_class=HTMLResponse)
async def tracking_page(request: Request):
    """
    Página de seguimiento de pedidos
    
    Permite a los clientes rastrear el estado de sus pedidos
    """
    return templates.TemplateResponse("tracking.html", {"request": request})


if __name__ == "__main__":
    # Ejecutar servidor de desarrollo
    uvicorn.run(app, host="0.0.0.0", port=8000)
